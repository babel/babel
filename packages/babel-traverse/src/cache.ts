import type { Node } from "@babel/types";
import type NodePath from "./path/index.ts";
import type Scope from "./scope/index.ts";

// The paths of nodes without a parent path. The paths of the other nodes are
// stored on their parent path: see getCachedPath.
let pathsCache = new WeakMap<Node, Map<Node, NodePath>>();
export { pathsCache as path };
export let scope = new WeakMap<Node, Scope>();

// The slots of a path whose child paths are all kept in its map, since it
// was returned by getCachedPaths or getOrCreateCachedPaths: its `node` matches
// no node, and the slots are never free.
const IN_MAP = { node: {} } as unknown as NodePath;

export function clear() {
  clearPath();
  clearScope();
}

export function clearPath() {
  pathsCache = new WeakMap();
}

export function clearScope() {
  scope = new WeakMap();
}

/**
 * Get the path of `node`, a child of `parent`. Most nodes have at most two
 * children, so a path keeps the paths of its children in two slots, and only
 * the others in a map: this avoids creating a map for most paths.
 */
export function getCachedPath(
  parent: Node,
  parentPath: NodePath | null | undefined,
  node: Node,
): NodePath | undefined {
  if (!parentPath) return pathsCache.get(parent)?.get(node);

  const first = parentPath._childPath0;
  if (first?.node === node) return first;
  const second = parentPath._childPath1;
  if (second?.node === node) return second;
  return parentPath._childPaths?.get(node);
}

/**
 * Store `path` as the path of `node`, a child of `parent`.
 */
export function setCachedPath(
  parent: Node,
  parentPath: NodePath | null | undefined,
  node: Node,
  path: NodePath,
) {
  if (!parentPath) {
    let paths = pathsCache.get(parent);
    if (!paths) pathsCache.set(parent, (paths = new Map()));
    paths.set(node, path);
    return;
  }

  // A node has only one path in its parent
  deleteCachedPath(parent, parentPath, node);
  if (parentPath._childPath0 === path || parentPath._childPath1 === path) {
    return;
  }

  // A slot is free when it holds no path, or a path that has been removed
  if (parentPath._childPath0?.node == null) {
    parentPath._childPath0 = path;
  } else if (parentPath._childPath1?.node == null) {
    parentPath._childPath1 = path;
  } else {
    (parentPath._childPaths ??= new Map()).set(node, path);
  }
}

/**
 * Like setCachedPath, when `node` has no cached path in `parent`.
 */
export function addCachedPath(
  parent: Node,
  parentPath: NodePath | null | undefined,
  node: Node,
  path: NodePath,
) {
  if (!parentPath) {
    setCachedPath(parent, parentPath, node, path);
  } else if (parentPath._childPath0?.node == null) {
    parentPath._childPath0 = path;
  } else if (parentPath._childPath1?.node == null) {
    parentPath._childPath1 = path;
  } else {
    (parentPath._childPaths ??= new Map()).set(node, path);
  }
}

/**
 * Remove the path of `node`, a child of `parent`, from the cache.
 */
export function deleteCachedPath(
  parent: Node,
  parentPath: NodePath | null | undefined,
  node: Node | null | undefined,
) {
  if (node == null) return;
  if (!parentPath) {
    pathsCache.get(parent)?.delete(node);
    return;
  }
  if (parentPath._childPath0?.node === node) {
    parentPath._childPath0 = undefined;
  } else if (parentPath._childPath1?.node === node) {
    parentPath._childPath1 = undefined;
  }
  parentPath._childPaths?.delete(node);
}

/**
 * Call `callback` with each cached path of the children of `parent`.
 */
export function forEachCachedPath(
  parent: Node,
  parentPath: NodePath | null | undefined,
  callback: (path: NodePath) => void,
) {
  if (!parentPath) {
    pathsCache.get(parent)?.forEach(callback);
    return;
  }
  const first = parentPath._childPath0;
  if (first !== undefined && first !== IN_MAP) callback(first);
  const second = parentPath._childPath1;
  if (second !== undefined && second !== IN_MAP) callback(second);
  parentPath._childPaths?.forEach(callback);
}

function moveToMap(parentPath: NodePath): Map<Node, NodePath> {
  if (parentPath._childPath0 === IN_MAP) return parentPath._childPaths!;
  // The paths in slots were usually created first
  const paths = new Map<Node, NodePath>();
  for (const path of [parentPath._childPath0, parentPath._childPath1]) {
    if (path?.node) paths.set(path.node, path);
  }
  parentPath._childPaths?.forEach((path, node) => paths.set(node, path));
  parentPath._childPaths = paths;
  parentPath._childPath0 = parentPath._childPath1 = IN_MAP;
  return paths;
}

/**
 * @deprecated Use getCachedPath. A path keeps most of the paths of its
 * children in slots: this moves them to its map, used from then on.
 */
export function getCachedPaths(
  path: NodePath<Node | null>,
): Map<Node, NodePath> | null | undefined {
  const { parent, parentPath } = path;
  if (!parentPath) return pathsCache.get(parent);
  return moveToMap(parentPath);
}

/**
 * @deprecated Use getCachedPath and setCachedPath. A path keeps most of the
 * paths of its children in slots: this moves them to its map, used from then
 * on.
 */
export function getOrCreateCachedPaths(
  node: Node,
  parentPath?: NodePath | null,
) {
  if (parentPath) return moveToMap(parentPath);

  let paths = pathsCache.get(node);
  if (!paths) pathsCache.set(node, (paths = new Map()));

  return paths;
}
