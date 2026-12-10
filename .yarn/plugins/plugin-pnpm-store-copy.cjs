// Modifies the yarn pnpm linker to copy store files
//
// 1. The linker hardlinks every file of every package into
//    node_modules/.store from Yarn's global index
//    (<globalFolder>/index/<xx>/<sha1>[<mode>].dat). Creating a hardlink is
//    slower than writing a small file (APFS: ~7k links/s vs ~28k writes/s),
//    and it fails across drives (EXDEV) and past 1023 links per file on NTFS
//    (@unicode/unicode-16.0.0 and 18.0.0 have ~2000 identical files). We copy
//    the files instead, like the node-modules linker: the store no longer
//    shares disk space with other projects.
//    Yarn issues for the failures: EXDEV
//    https://github.com/yarnpkg/berry/issues/5326, NTFS link limit
//    https://github.com/yarnpkg/berry/issues/6044. Fix with a copy fallback
//    (open): https://github.com/yarnpkg/berry/pull/7067.
//
// 2. The linker copies every package again on every install. Existing files are
//    kept, but it still stats every file. Like the node-modules linker's
//    .yarn-state.yml, we record the store packages that the last successful
//    install populated, and skip them while they still exist and come from
//    the same cache archive.
//
// The store isn't checked for missing or modified files. `yarn install
// --check-cache` repairs it: it copies the packages over the store.

"use strict";

const STATE_FILE = ".yarn-store-state.json";
// Bump to discard the install states of earlier versions of this plugin
const FORMAT_VERSION = 1;

module.exports = {
  name: "plugin-pnpm-store-copy",
  factory(require) {
    const { Project } = require("@yarnpkg/core");
    const { ppath, xfs } = require("@yarnpkg/fslib");

    // storeFolder -> { previous: Promise<Map>, next: Map }, maps from the
    // package path relative to the store to the archive it was copied from
    const states = new Map();

    function getState(storeFolder) {
      let state = states.get(storeFolder);
      if (!state) {
        const statePath = ppath.join(storeFolder, STATE_FILE);
        state = {
          next: new Map(),
          previous: (async () => {
            try {
              const content = await xfs.readFilePromise(statePath, "utf8");
              // If this install fails, the next one copies every package again
              await xfs.unlinkPromise(statePath);
              const { version, packages } = JSON.parse(content);
              return new Map(
                version === FORMAT_VERSION ? Object.entries(packages) : []
              );
            } catch {
              return new Map();
            }
          })(),
        };
        states.set(storeFolder, state);
      }
      return state;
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
      opts = { ...opts, linkStrategy: null };

      // The linker copies packages to <storeFolder>/<slug>/package
      const archive = opts.baseFs?.getRealPath();
      if (
        ppath.basename(destination) !== "package" ||
        !archive?.endsWith(".zip")
      ) {
        return copyPromise.call(this, destination, source, opts);
      }

      const storeFolder = ppath.dirname(ppath.dirname(destination));
      const key = ppath.relative(storeFolder, destination);
      const sourceKey = `${archive}#${source}`;
      const state = getState(storeFolder);

      if (
        !repair &&
        (await state.previous).get(key) === sourceKey &&
        // The linker creates the destination folder before copying
        (await xfs.existsPromise(ppath.join(destination, "package.json")))
      ) {
        state.next.set(key, sourceKey);
        return;
      }

      // Mocked packages share the archive path of the real package, so they
      // must not reach the install state
      if (await isMocked(opts.baseFs, source)) {
        return copyPromise.call(this, destination, source, opts);
      }

      await copyPromise.call(this, destination, source, {
        ...opts,
        overwrite: repair,
      });
      state.next.set(key, sourceKey);
    };

    // `yarn install --check-cache` repairs the store: it copies the packages
    // over it
    let repair = false;
    const { linkEverything } = Project.prototype;
    Project.prototype.linkEverything = async function (opts) {
      repair = opts.cache.check;
      try {
        return await linkEverything.call(this, opts);
      } finally {
        repair = false;
      }
    };

    return {
      hooks: {
        async afterAllInstalled(project) {
          const storeFolder = project.configuration.get("pnpmStoreFolder");
          const state = states.get(storeFolder);
          if (!state) return;
          states.delete(storeFolder);

          const entries = [...state.next].sort(([a], [b]) =>
            a < b ? -1 : a > b ? 1 : 0
          );
          const content = {
            version: FORMAT_VERSION,
            packages: Object.fromEntries(entries),
          };
          await xfs.writeFilePromise(
            ppath.join(storeFolder, STATE_FILE),
            JSON.stringify(content, null, 2) + "\n"
          );
        },
      },
    };
  },
};
