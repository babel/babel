import assert from "node:assert/strict";
import { once } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as watcher from "../lib/babel/watcher.js";

it("notifies dependents when an explicit dependency inside an ignored directory changes", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "babel-watch-"));
  const ignored = path.join(root, "vendor");
  const source = path.join(root, "index.js");
  const dependency = path.join(ignored, "plugin.txt");
  const ignoredFile = path.join(ignored, "index.js");
  const handle = watcher.enable([ignored]);
  let timeout;
  try {
    fs.mkdirSync(ignored);
    fs.writeFileSync(source, "");
    fs.writeFileSync(dependency, "initial");
    fs.writeFileSync(ignoredFile, "");

    const ready = once(handle, "ready", { signal: AbortSignal.timeout(5000) });
    watcher.watch(root);
    watcher.updateExternalDependencies(source, new Set([dependency]));
    watcher.startWatcher();
    await ready;

    const watched = handle.getWatched();
    assert.ok(!watched[ignored]?.includes(path.basename(ignoredFile)));

    const changed = new Promise((resolve, reject) => {
      timeout = setTimeout(
        () => reject(new Error("Dependency change was not reported")),
        4000,
      );
      watcher.onFilesChange((filenames, event, cause) => {
        if (cause === dependency) resolve({ filenames, event, cause });
      });
    });
    fs.writeFileSync(dependency, "updated dependency");
    const { filenames, event, cause } = await changed;
    assert.equal(event, "change");
    assert.equal(cause, dependency);
    assert.deepEqual(filenames, [dependency, source]);
  } finally {
    clearTimeout(timeout);
    watcher.updateExternalDependencies(source, new Set());
    await handle.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
}, 15000);
