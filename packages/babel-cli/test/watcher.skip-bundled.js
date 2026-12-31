import assert from "node:assert/strict";
import { once } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as watcher from "../lib/babel/watcher.js";

it("skips ignored directories without skipping similarly named siblings", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "babel-watch-"));
  const ignored = path.join(root, "vendor");
  const sibling = path.join(root, "vendor-src");
  const dependency = path.join(sibling, "plugin.txt");
  const handle = watcher.enable([
    path.relative(process.cwd(), ignored),
    dependency,
    "**/*.js",
  ]);
  try {
    fs.mkdirSync(ignored);
    fs.mkdirSync(sibling);
    fs.writeFileSync(path.join(ignored, "index.js"), "");
    fs.writeFileSync(path.join(sibling, "index.js"), "");

    fs.writeFileSync(dependency, "");
    const ready = once(handle, "ready");
    watcher.watch(root);
    watcher.updateExternalDependencies(
      path.join(sibling, "index.js"),
      new Set([dependency]),
    );
    watcher.startWatcher();
    await ready;

    const watched = handle.getWatched();
    assert.equal(watched[ignored], undefined);
    assert.deepEqual(watched[sibling].sort(), ["index.js", "plugin.txt"]);
  } finally {
    await handle.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
});
