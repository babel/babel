/**
 * A content-addressed cache for the build outputs.
 *
 * An entry is either a single file or a tree of files, stored under a key
 * that is a digest of everything the output depends on. Since the keys do not
 * contain absolute paths, the cache directory can be shared between multiple
 * checkouts of the repository by setting `BABEL_BUILD_CACHE_DIR`.
 *
 * Set `BABEL_BUILD_CACHE=false` to disable it.
 */

import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

const setting = process.env.BABEL_BUILD_CACHE;
export const enabled = setting !== "0" && setting !== "false";

const root = path.resolve(
  process.env.BABEL_BUILD_CACHE_DIR || "node_modules/.cache/babel-build"
);

/** Tree entries are large: keep only the most recent ones of each kind. */
const MAX_TREES_PER_KIND = 12;
/** Entries that have not been used for this long are removed. */
const MAX_AGE = 30 * 24 * 60 * 60 * 1000;
const PRUNE_INTERVAL = 24 * 60 * 60 * 1000;

export function digest(...parts: (string | Buffer)[]): string {
  const hash = createHash("sha1");
  for (const part of parts) {
    // Length-prefixed, so that the boundaries between the parts are unambiguous
    hash.update(`${part.length}:`);
    hash.update(part);
  }
  return hash.digest("hex");
}

/**
 * @returns the digest of the file contents, or a constant when it does not exist
 */
export function digestFile(filename: string): string {
  try {
    return digest(fs.readFileSync(filename));
  } catch (err: any) {
    if (err.code !== "ENOENT" && err.code !== "EISDIR") throw err;
    return "<missing>";
  }
}

export function entryPath(kind: string, key: string): string {
  return path.join(root, kind, key.slice(0, 2), key);
}

function readIfExists(filename: string): Buffer | null {
  try {
    return fs.readFileSync(filename);
  } catch (err: any) {
    if (err.code !== "ENOENT") throw err;
    return null;
  }
}

/**
 * Write a file only if its contents changed, so that unchanged files keep their
 * modification time.
 * @returns whether the file has been written
 */
export function writeIfChanged(
  filename: string,
  content: string | Buffer
): boolean {
  const buffer = typeof content === "string" ? Buffer.from(content) : content;
  if (readIfExists(filename)?.equals(buffer)) return false;
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  fs.writeFileSync(filename, buffer, { mode: 0o644 });
  return true;
}

let tmpId = 0;

/**
 * Store an entry: `write` writes it to a temporary location, which is then
 * moved to its final location, so that an entry is never partially written.
 * When another process stored the same entry in the meantime, theirs is kept.
 *
 * Storing an entry is an optimization: it must not fail the build.
 */
function store(entry: string, write: (tmp: string) => void) {
  const tmp = `${entry}.${process.pid}.${tmpId++}.tmp`;
  try {
    fs.mkdirSync(path.dirname(entry), { recursive: true });
    write(tmp);
    fs.renameSync(tmp, entry);
  } catch {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

function markUsed(entry: string) {
  const now = new Date();
  try {
    fs.utimesSync(entry, now, now);
  } catch {}
}

export function has(kind: string, key: string): boolean {
  return enabled && fs.existsSync(entryPath(kind, key));
}

/**
 * @returns The contents of a single file entry, or null if it does not exist
 */
export function readFile(kind: string, key: string): string | null {
  if (!enabled) return null;
  const entry = entryPath(kind, key);
  const content = readIfExists(entry);
  if (content !== null) markUsed(entry);
  return content?.toString() ?? null;
}

/**
 * Restore a single file entry to `dest`. An empty entry means that there is
 * no output.
 * @returns whether the entry exists
 */
export function restoreFile(kind: string, key: string, dest: string): boolean {
  if (!enabled) return false;
  const entry = entryPath(kind, key);
  const content = readIfExists(entry);
  if (content === null) return false;
  if (content.length > 0) writeIfChanged(dest, content);
  markUsed(entry);
  return true;
}

export function storeFile(kind: string, key: string, content: string) {
  if (!enabled) return;
  store(entryPath(kind, key), tmp => fs.writeFileSync(tmp, content));
}

function listFiles(dir: string): string[] {
  let entries;
  try {
    entries = fs.readdirSync(dir, { recursive: true, withFileTypes: true });
  } catch (err: any) {
    if (err.code !== "ENOENT") throw err;
    return [];
  }
  return entries
    .filter(entry => entry.isFile())
    .map(entry =>
      path
        .relative(dir, path.join(entry.parentPath, entry.name))
        .replaceAll("\\", "/")
    );
}

/**
 * Restore a tree entry: every file is written to its path relative to the
 * current working directory.
 * @param cleanDirs Directories that the entry is the full contents of: files
 * in them that are not part of the entry are removed.
 * @returns whether the entry exists
 */
export function restoreTree(
  kind: string,
  key: string,
  cleanDirs: string[] = []
): boolean {
  if (!enabled) return false;
  const entry = entryPath(kind, key);
  // Before reading it, so that it's not pruned by another build
  markUsed(entry);
  const files = listFiles(entry);
  if (files.length === 0) return false;
  for (const file of files) {
    const content = readIfExists(path.join(entry, file));
    // The entry has just been pruned by another build
    if (content === null) return false;
    writeIfChanged(file, content);
  }
  const expected = new Set(files);
  for (const dir of cleanDirs) {
    for (const file of listFiles(dir)) {
      const filename = path.posix.join(dir, file);
      if (!expected.has(filename)) fs.rmSync(filename);
    }
  }
  return true;
}

/**
 * @param files Paths relative to the current working directory
 */
export function storeTree(kind: string, key: string, files: string[]) {
  if (!enabled) return;
  const entry = entryPath(kind, key);
  if (fs.existsSync(entry)) return;
  store(entry, tmp => {
    for (const file of files) {
      const dest = path.join(tmp, file);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(file, dest);
    }
  });
}

/**
 * Expand a list of files and directories, relative to the current working
 * directory, to the list of files.
 */
export function expandFiles(paths: string[]): string[] {
  return paths.flatMap(file =>
    fs.statSync(file, { throwIfNoEntry: false })?.isDirectory()
      ? listFiles(file).map(name => path.posix.join(file, name))
      : [file]
  );
}

/**
 * Remove an entry. It is renamed first, so that another build never reads a
 * partially removed tree.
 */
function remove(entry: string) {
  let removed = entry;
  if (!entry.endsWith(".tmp")) {
    removed = `${entry}.${process.pid}.${tmpId++}.tmp`;
    try {
      fs.renameSync(entry, removed);
    } catch {
      return;
    }
  }
  fs.rmSync(removed, { recursive: true, force: true });
}

function entriesOf(dir: string) {
  const entries = [];
  for (const prefix of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!prefix.isDirectory()) continue;
    const prefixDir = path.join(dir, prefix.name);
    for (const name of fs.readdirSync(prefixDir)) {
      const filename = path.join(prefixDir, name);
      const stat = fs.statSync(filename, { throwIfNoEntry: false });
      if (stat) entries.push({ filename, stat });
    }
  }
  return entries;
}

/**
 * Remove the entries that are unlikely to be used again. Tree entries are
 * checked on every call, single file entries at most once a day.
 */
export function prune() {
  if (!enabled || !fs.existsSync(root)) return;
  const now = Date.now();
  const stamp = path.join(root, ".last-prune");
  const lastPrune = fs.statSync(stamp, { throwIfNoEntry: false })?.mtimeMs ?? 0;
  const pruneAll = now - lastPrune > PRUNE_INTERVAL;

  for (const kind of fs.readdirSync(root, { withFileTypes: true })) {
    if (!kind.isDirectory()) continue;
    const kindDir = path.join(root, kind.name);
    const isTreeKind = !kind.name.startsWith("file-");
    if (!isTreeKind && !pruneAll) continue;
    const entries = entriesOf(kindDir).sort(
      (a, b) => b.stat.mtimeMs - a.stat.mtimeMs
    );
    entries.forEach(({ filename, stat }, i) => {
      if (
        // leftovers of an interrupted build
        (filename.endsWith(".tmp") && now - stat.mtimeMs > PRUNE_INTERVAL) ||
        now - stat.mtimeMs > MAX_AGE ||
        (isTreeKind && i >= MAX_TREES_PER_KIND)
      ) {
        remove(filename);
      }
    });
  }
  if (pruneAll) fs.writeFileSync(stamp, "");
}
