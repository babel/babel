// Modifies the yarn pnpm linker to copy store files
//
// 1. The linker hardlinks every file of every package into
//    node_modules/.store from Yarn's global index
//    (<globalFolder>/index/<xx>/<sha1>[<mode>].dat). Creating a hardlink is
//    slower than writing a small file (APFS: ~7k links/s vs ~28k writes/s),
//    and it fails across drives (EXDEV) and past 1023 links per file on NTFS
//    (@unicode/unicode-16.0.0 and 18.0.0 have ~2000 identical files). We copy
//    the files instead, like the node-modules linker.
//    Yarn issues for the failures: EXDEV
//    https://github.com/yarnpkg/berry/issues/5326, NTFS link limit
//    https://github.com/yarnpkg/berry/issues/6044. Fix with a copy fallback
//    (open): https://github.com/yarnpkg/berry/pull/7067.
//
// 2. A copied store doesn't share disk space with other projects. Like pnpm,
//    on file systems that support copy-on-write clones we instead extract each
//    package once, into <globalFolder>/pnpm-store-clones, and clone it into
//    the store: the store shares the blocks of the extracted files until they
//    are modified.
//    - On macOS (APFS), we clone the package directory with a single
//      clonefile(2) call, which is much faster than copying or cloning its
//      files one by one. Node.js can't clone files on macOS (COPYFILE_FICLONE
//      copies, COPYFILE_FICLONE_FORCE fails with ENOSYS), so two JavaScript
//      for Automation processes call clonefile(2): APFS clones don't scale
//      past two concurrent callers.
//    - On Linux (Btrfs, XFS), we clone the files one by one with
//      fs.copyFile(COPYFILE_FICLONE), that is ioctl(FICLONE), in a worker
//      thread: on Btrfs, synchronous calls in a single thread are twice as
//      fast as asynchronous ones, and more threads are slower.
//    If cloning fails, for example when the store is on another volume than
//    the global folder, or on a file system without clones (ext4), we copy the
//    packages instead. Delete the folder to reclaim the space of packages that
//    are no longer used.
//
//    With enableGlobalCache, Yarn names an archive after the package locator
//    only, not its content: when the content of a package changes (for example
//    a version republished to a local registry for the E2E tests), Yarn
//    replaces the archive at the same path. We key the clones on the size and
//    modification time of the archive too, so that they are extracted again.
//
// 3. The linker copies every package again on every install. Existing files are
//    kept, but it still stats every file. Like the node-modules linker's
//    .yarn-state.yml, we record the store packages that the last successful
//    install populated, and skip them while they still exist and come from
//    the same cache archive (same path, size and modification time).
//
// Neither the store nor the clones are checked for missing or modified files.
// `yarn install --check-cache` repairs both: it extracts the project's packages
// again into the clone folder, and copies them over the store.

"use strict";

const CLONES_FOLDER = "pnpm-store-clones";
// Bump to discard the install states and clones of earlier versions of this
// plugin
const FORMAT_VERSION = 1;

// macOS: reads [id, source, destination] lines from stdin, clones the source
// directory with clonefile(2), and writes [id, errno] lines to stdout
const CLONEFILE_HELPER = `
ObjC.bindFunction("clonefile", ["int", ["char *", "char *", "unsigned int"]]);
ObjC.bindFunction("__error", ["int *", []]);
const stdin = $.NSFileHandle.fileHandleWithStandardInput;
const stdout = $.NSFileHandle.fileHandleWithStandardOutput;
let buffer = "";
for (let data; (data = stdin.availableData).length > 0; ) {
  buffer += $.NSString.alloc.initWithDataEncoding(data, $.NSUTF8StringEncoding).js;
  const lines = buffer.split("\\n");
  buffer = lines.pop();
  let output = "";
  for (const line of lines) {
    const [id, source, destination] = JSON.parse(line);
    const errno = $.clonefile(source, destination, 0) === 0 ? 0 : $.__error()[0];
    output += JSON.stringify([id, errno]) + "\\n";
  }
  stdout.writeData($(output).dataUsingEncoding($.NSUTF8StringEncoding));
}
`;

// Linux: receives [id, source, destination] messages, clones the files of the
// source directory one by one with their modes and times into a temporary
// directory, renames it to the destination, and replies with [id, error code or
// null]
const FICLONE_WORKER = `
const { randomBytes } = require("node:crypto");
const fs = require("node:fs");
const { parentPort } = require("node:worker_threads");
function clone(source, destination) {
  const stat = fs.lstatSync(source);
  if (stat.isDirectory()) {
    fs.mkdirSync(destination);
    for (const entry of fs.readdirSync(source)) {
      clone(source + "/" + entry, destination + "/" + entry);
    }
    fs.chmodSync(destination, stat.mode & 0o777);
  } else if (stat.isSymbolicLink()) {
    fs.symlinkSync(fs.readlinkSync(source), destination);
  } else {
    // Keeps the mode of the source
    fs.copyFileSync(source, destination, fs.constants.COPYFILE_FICLONE);
  }
  fs.lutimesSync(destination, stat.atime, stat.mtime);
}
parentPort.on("message", ([id, source, destination]) => {
  const tempPath = destination + "-" + randomBytes(4).toString("hex") + ".tmp";
  try {
    clone(source, tempPath);
    fs.renameSync(tempPath, destination);
    parentPort.postMessage([id, null]);
  } catch (err) {
    fs.rmSync(tempPath, { recursive: true, force: true });
    parentPort.postMessage([id, err.code ?? "EFAIL"]);
  }
});
`;

module.exports = {
  name: "plugin-pnpm-store-copy",
  factory(require) {
    const { spawn } = require("node:child_process");
    const { randomBytes } = require("node:crypto");
    const { constants } = require("node:fs");
    const os = require("node:os");
    const { Worker } = require("node:worker_threads");
    const { Project } = require("@yarnpkg/core");
    const { npath, ppath, VirtualFS, xfs } = require("@yarnpkg/fslib");

    const errnoCodes = new Map(
      Object.entries(os.constants.errno).map(([code, errno]) => [errno, code])
    );

    // For each store, previous and next map the package path relative to
    // the store to the archive it was copied from.
    const states = new Map();

    async function readState(statePath, storeFolder) {
      try {
        const content = await xfs.readFilePromise(statePath, "utf8");
        // If this install fails, the next one copies every package again
        await xfs.unlinkPromise(statePath);
        const state = JSON.parse(content);
        if (
          state.version === FORMAT_VERSION &&
          state.storeFolder === storeFolder
        ) {
          return new Map(Object.entries(state.packages));
        }
      } catch {
        // No usable install state
      }
      return new Map();
    }

    // storeFolder -> Promise<clone folder, or null if we can't clone into
    // the store>
    const cloneFolders = new Map();

    function getCloneFolder(storeFolder, globalFolder) {
      let cloneFolder = cloneFolders.get(storeFolder);
      if (!cloneFolder) {
        cloneFolder = probeCloneFolder(storeFolder, globalFolder);
        cloneFolders.set(storeFolder, cloneFolder);
      }
      return cloneFolder;
    }

    // Checks that we can clone from the global folder to the store, which
    // requires them to be on the same volume
    async function probeCloneFolder(storeFolder, globalFolder) {
      if (process.platform !== "darwin" && process.platform !== "linux") {
        return null;
      }
      const cloneFolder = ppath.join(
        globalFolder,
        CLONES_FOLDER,
        `v${FORMAT_VERSION}`
      );
      const probe = `${randomBytes(4).toString("hex")}.tmp`;
      const source = ppath.join(cloneFolder, probe);
      const destination = ppath.join(storeFolder, probe);
      try {
        await xfs.mkdirpPromise(cloneFolder);
        await xfs.mkdirpPromise(storeFolder);
        if (process.platform === "darwin") {
          await xfs.mkdirPromise(source);
          const error = await getCloner().clone(source, destination);
          return error === null ? cloneFolder : null;
        }
        await xfs.writeFilePromise(source, "");
        // Unlike COPYFILE_FICLONE, fails instead of copying
        await xfs.copyFilePromise(
          source,
          destination,
          constants.COPYFILE_FICLONE_FORCE
        );
        getCloner();
        return cloneFolder;
      } catch {
        return null;
      } finally {
        await Promise.all([
          xfs.removePromise(source),
          xfs.removePromise(destination),
        ]).catch(() => {});
      }
    }

    let cloner = null;
    let cloneFailed = false;

    function getCloner() {
      return (cloner ??= createCloner());
    }

    // Clones package directories, see the top of the file
    function createCloner() {
      const helpers =
        process.platform === "darwin"
          ? [createClonefileHelper(), createClonefileHelper()]
          : [createFicloneWorker()];
      return {
        // Resolves to null, or to the error code
        clone(source, destination) {
          if (cloneFailed) return Promise.resolve("EFAIL");
          const helper = helpers.reduce((a, b) =>
            b.requests.size < a.requests.size ? b : a
          );
          return helper.clone(
            npath.fromPortablePath(source),
            npath.fromPortablePath(destination)
          );
        },
        close() {
          for (const helper of helpers) helper.close();
        },
      };
    }

    // Tracks the requests sent to a helper, and keeps Yarn alive only while
    // some are pending
    function createRequests(handles) {
      const pending = new Map();
      let nextId = 0;
      const setRef = ref => {
        for (const handle of handles) ref ? handle.ref() : handle.unref();
      };
      setRef(false);
      return {
        get size() {
          return pending.size;
        },
        add(resolve) {
          if (pending.size === 0) setRef(true);
          pending.set(nextId, resolve);
          return nextId++;
        },
        settle(id, error) {
          pending.get(id)?.(error);
          pending.delete(id);
          if (pending.size === 0) setRef(false);
        },
        fail() {
          cloneFailed = true;
          for (const resolve of pending.values()) resolve("EFAIL");
          pending.clear();
          setRef(false);
        },
      };
    }

    function createClonefileHelper() {
      const child = spawn(
        "osascript",
        ["-l", "JavaScript", "-e", CLONEFILE_HELPER],
        { stdio: ["pipe", "pipe", "ignore"] }
      );
      const requests = createRequests([child, child.stdin, child.stdout]);
      const fail = () => requests.fail();
      child.on("error", fail);
      child.on("exit", fail);
      child.stdin.on("error", fail);

      let buffer = "";
      child.stdout.setEncoding("utf8");
      child.stdout.on("data", chunk => {
        const lines = (buffer + chunk).split("\n");
        buffer = lines.pop();
        for (const line of lines) {
          const [id, errno] = JSON.parse(line);
          requests.settle(
            id,
            errno === 0 ? null : (errnoCodes.get(errno) ?? "EFAIL")
          );
        }
      });

      return {
        requests,
        clone(source, destination) {
          return new Promise(resolve => {
            const request = JSON.stringify([
              requests.add(resolve),
              source,
              destination,
            ]);
            // Keep the stream ASCII, so that chunks never split a character
            child.stdin.write(
              request.replace(
                /[^\0-\x7f]/g,
                c => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`
              ) + "\n"
            );
          });
        },
        close() {
          child.removeListener("exit", fail);
          child.stdin.end();
        },
      };
    }

    function createFicloneWorker() {
      const worker = new Worker(FICLONE_WORKER, { eval: true });
      const requests = createRequests([worker]);
      const fail = () => requests.fail();
      worker.on("error", fail);
      worker.on("exit", fail);
      worker.on("message", ([id, error]) => requests.settle(id, error));

      return {
        requests,
        clone(source, destination) {
          return new Promise(resolve => {
            worker.postMessage([requests.add(resolve), source, destination]);
          });
        },
        close() {
          worker.removeListener("exit", fail);
          worker.terminate();
        },
      };
    }

    // Extracts a package into the clone folder, atomically since other
    // installs may use it concurrently. With `replace`, replaces an existing
    // extraction. Returns whether the package is extracted.
    async function extractPackage(clonePath, source, opts, replace) {
      const suffix = randomBytes(4).toString("hex");
      const tempPath = `${clonePath}-${suffix}.tmp`;
      const oldPath = `${clonePath}-${suffix}.old`;
      try {
        await copyPromise.call(xfs, tempPath, source, opts);
        try {
          await xfs.renamePromise(tempPath, clonePath);
        } catch (err) {
          if (!(await xfs.existsPromise(clonePath))) throw err;
          if (replace) {
            await xfs.renamePromise(clonePath, oldPath);
            await xfs.renamePromise(tempPath, clonePath);
          }
        }
        return true;
      } catch {
        return false;
      } finally {
        await Promise.all([
          xfs.removePromise(tempPath),
          xfs.removePromise(oldPath),
        ]).catch(() => {});
      }
    }

    // Returns whether `destination` is a clone of `source`
    async function clonePackage(
      cloneFolder,
      archiveVersion,
      destination,
      source,
      opts
    ) {
      const archive = opts.baseFs.getRealPath();
      const clonePath = ppath.join(
        cloneFolder,
        `${ppath.basename(archive, ".zip")}-${archiveVersion}`,
        source
      );

      if (repair && !(await extractPackage(clonePath, source, opts, true))) {
        return false;
      }

      // The linker creates the destination folder, but we clone it. If it isn't
      // empty, copy into it.
      try {
        await xfs.rmdirPromise(destination);
      } catch (err) {
        if (err.code !== "ENOENT") return false;
      }

      let error = await getCloner().clone(clonePath, destination);
      if (
        error === "ENOENT" &&
        (await extractPackage(clonePath, source, opts, false))
      ) {
        error = await getCloner().clone(clonePath, destination);
      }
      if (error === null) return true;

      // A missing clone isn't a reason to stop cloning the other packages
      if (error !== "ENOENT") cloneFailed = true;
      await xfs.mkdirPromise(destination, { recursive: true });
      return false;
    }

    // Yarn installs packages that don't match `supportedArchitectures` as a
    // package.json with `"mocked": true`, from the path of the real archive
    async function isMocked(baseFs, source) {
      try {
        const manifest = await baseFs.readJsonPromise(
          ppath.join(source, "package.json")
        );
        return manifest.mocked === true && manifest.version === undefined;
      } catch {
        return false;
      }
    }

    const copyPromise = xfs.copyPromise;
    xfs.copyPromise = async function (destination, source, opts) {
      // Only the pnpm linker copies with this strategy
      if (opts?.linkStrategy?.type !== "HardlinkFromIndex") {
        return copyPromise.call(this, destination, source, opts);
      }
      const globalFolder = ppath.dirname(opts.linkStrategy.indexPath);
      opts = { ...opts, linkStrategy: null };

      // The linker copies packages to <storeFolder>/<slug>/package
      const archive = opts.baseFs?.getRealPath();
      if (
        ppath.basename(destination) !== "package" ||
        !archive?.endsWith(".zip")
      ) {
        return copyPromise.call(this, destination, source, opts);
      }

      // Yarn replaces the archive when the content of the package changes,
      // see the top of the file
      let archiveVersion;
      try {
        const { size, mtimeMs } = await xfs.statPromise(
          VirtualFS.resolveVirtual(archive)
        );
        archiveVersion = `${size}-${mtimeMs}`;
      } catch {
        // Mocked packages may come from an archive that Yarn didn't fetch
        return copyPromise.call(this, destination, source, opts);
      }

      const storeFolder = ppath.dirname(ppath.dirname(destination));
      const key = ppath.relative(storeFolder, destination);
      const sourceKey = `${archive}#${archiveVersion}#${source}`;
      const state = states.get(storeFolder);

      if (
        !repair &&
        state.previous.get(key) === sourceKey &&
        // The linker creates the destination folder before copying
        (await xfs.existsPromise(ppath.join(destination, "package.json")))
      ) {
        state.next.set(key, sourceKey);
        return;
      }

      // Mocked packages share the archive path of the real package, so they
      // must not reach the clones or the install state
      if (await isMocked(opts.baseFs, source)) {
        return copyPromise.call(this, destination, source, opts);
      }

      const cloneFolder = await getCloneFolder(storeFolder, globalFolder);
      if (
        !cloneFolder ||
        cloneFailed ||
        !(await clonePackage(
          cloneFolder,
          archiveVersion,
          destination,
          source,
          opts
        ))
      ) {
        // Replace the files of an earlier copy, which may be outdated or
        // incomplete (for example after ENOSPC)
        await copyPromise.call(this, destination, source, {
          ...opts,
          overwrite: true,
        });
      }
      state.next.set(key, sourceKey);
    };

    // `yarn install --check-cache` repairs the store and the clones: it
    // extracts the packages again, and copies them over the store
    let repair = false;
    const { linkEverything } = Project.prototype;
    Project.prototype.linkEverything = async function (opts) {
      if (this.configuration.get("nodeLinker") === "pnpm") {
        const storeFolder = this.configuration.get("pnpmStoreFolder");
        // Yarn removes non-package entries from the store while linking.
        const statePath = ppath.join(
          this.cwd,
          "node_modules",
          ".yarn-store-state.json"
        );
        states.set(storeFolder, {
          statePath,
          previous: await readState(statePath, storeFolder),
          next: new Map(),
        });
      }
      repair = opts.cache.check;
      try {
        return await linkEverything.call(this, opts);
      } finally {
        repair = false;
      }
    };

    return {
      hooks: {
        validateProject(project) {
          // Probe while Yarn resolves and fetches the packages
          const { configuration } = project;
          if (configuration.get("nodeLinker") === "pnpm") {
            getCloneFolder(
              configuration.get("pnpmStoreFolder"),
              configuration.get("globalFolder")
            );
          }
        },

        async afterAllInstalled(project) {
          cloner?.close();
          cloner = null;
          cloneFolders.clear();

          const storeFolder = project.configuration.get("pnpmStoreFolder");
          const state = states.get(storeFolder);
          if (!state) return;
          states.delete(storeFolder);

          const entries = [...state.next].sort(([a], [b]) =>
            a < b ? -1 : a > b ? 1 : 0
          );
          const content = {
            version: FORMAT_VERSION,
            storeFolder,
            packages: Object.fromEntries(entries),
          };
          await xfs.writeFilePromise(
            state.statePath,
            JSON.stringify(content, null, 2) + "\n"
          );
        },
      },
    };
  },
};
