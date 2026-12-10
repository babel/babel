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
//
// 2. The linker copies every package again on every install. Existing files are
//    kept, but it still stats every file. Like the node-modules linker's
//    .yarn-state.yml, we record the store packages that the last successful
//    install populated, and skip them while they still exist and come from
//    the same cache archive. Delete node_modules to repopulate the store.

"use strict";

const STATE_FILE = ".yarn-store-state.json";

module.exports = {
  name: "plugin-pnpm-store-copy",
  factory(require) {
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
              return new Map(Object.entries(JSON.parse(content)));
            } catch {
              return new Map();
            }
          })(),
        };
        states.set(storeFolder, state);
      }
      return state;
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
        (await state.previous).get(key) !== sourceKey ||
        // The linker creates the destination folder before copying
        !(await xfs.existsPromise(ppath.join(destination, "package.json")))
      ) {
        await copyPromise.call(this, destination, source, opts);
      }
      state.next.set(key, sourceKey);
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
          await xfs.writeFilePromise(
            ppath.join(storeFolder, STATE_FILE),
            JSON.stringify(Object.fromEntries(entries), null, 2) + "\n"
          );
        },
      },
    };
  },
};
