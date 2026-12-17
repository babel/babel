import type { Node } from "@babel/types";
import type NodePath from "./path/index.ts";
import type Scope from "./scope/index.ts";

// The paths of nodes without a parent path. The paths of the other nodes are
// stored on their parent path: see getCachedPath.
let rootPathsCache = new WeakMap<Node, Map<Node, NodePath>>();
export { rootPathsCache as path };
export let scope = new WeakMap<Node, Scope>();

// The first slot of a path whose child paths are all kept in its map, since
// it was returned by getCachedPaths or getOrCreateCachedPaths: its `node`
// matches no node, and the slot is never free. Its type is not a NodePath, so
// that it cannot be returned as one.
export interface InMap {
  readonly node: object;
  readonly __inMap: true;
}
const IN_MAP = { node: {} } as InMap;

function isNotInMap(
  slot: NodePath | InMap | undefined,
): slot is NodePath | undefined {
  return slot !== IN_MAP;
}

export function clear() {
  clearPath();
  clearScope();
}

export function clearPath() {
  rootPathsCache = new WeakMap();
}

export function clearScope() {
  scope = new WeakMap();
}

/**
 * Get the path of `node`, a child of `parent`. Most nodes have at most two
 * children, so a path keeps the paths of its children in two slots. Once it
 * has more, the second slot holds a map of the paths not in the first slot:
 * this avoids creating a map for most paths.
 */
export function getCachedPath(
  parent: Node,
  parentPath: NodePath | null | undefined,
  node: Node,
): NodePath | undefined {
  if (!parentPath) return rootPathsCache.get(parent)?.get(node);

  const first = parentPath._childPath0;
  // The `node` of IN_MAP is no node
  if (first?.node === node) return first as NodePath;
  const second = parentPath._childPath1;
  if (second === undefined) return undefined;
  if (second instanceof Map) return second.get(node);
  return second.node === node ? second : undefined;
}

/**
 * Store `path` as the path of `node`, a child of `parent`. `path.node` must
 * already be `node`.
 */
export function setCachedPath(
  parent: Node,
  parentPath: NodePath | null | undefined,
  node: Node,
  path: NodePath,
) {
  if (!parentPath) {
    let paths = rootPathsCache.get(parent);
    if (!paths) rootPathsCache.set(parent, (paths = new Map()));
    paths.set(node, path);
    return;
  }

  // A node has only one path in its parent, so remove the path that `node`
  // may already have: a Map would overwrite it, but a slot would keep it.
  // Since `path.node` is already `node`, this also removes `path` itself if it
  // is cached, so that it is not stored twice.
  deleteCachedPath(parent, parentPath, node);
  addCachedPath(parent, parentPath, node, path);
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
    return;
  }
  // A slot is free when it holds no path, or a path that has been removed
  if (parentPath._childPath0?.node == null) {
    parentPath._childPath0 = path;
    return;
  }
  const second = parentPath._childPath1;
  if (second instanceof Map) {
    second.set(node, path);
  } else if (second?.node == null) {
    parentPath._childPath1 = path;
  } else {
    parentPath._childPath1 = new Map([
      [second.node, second],
      [node, path],
    ]);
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
    rootPathsCache.get(parent)?.delete(node);
    return;
  }
  if (parentPath._childPath0?.node === node) {
    parentPath._childPath0 = undefined;
  }
  const second = parentPath._childPath1;
  if (second instanceof Map) {
    second.delete(node);
  } else if (second?.node === node) {
    parentPath._childPath1 = undefined;
  }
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
    rootPathsCache.get(parent)?.forEach(callback);
    return;
  }
  const first = parentPath._childPath0;
  if (first !== undefined && isNotInMap(first)) callback(first);
  const second = parentPath._childPath1;
  if (second instanceof Map) second.forEach(callback);
  else if (second !== undefined) callback(second);
}

function moveToMap(parentPath: NodePath): Map<Node, NodePath> {
  const first = parentPath._childPath0;
  const second = parentPath._childPath1;
  if (!isNotInMap(first)) return second as Map<Node, NodePath>;
  // The path in the first slot was usually created first
  const paths = new Map<Node, NodePath>();
  if (first?.node) paths.set(first.node, first);
  if (second instanceof Map) {
    second.forEach((path, node) => paths.set(node, path));
  } else if (second?.node) {
    paths.set(second.node, second);
  }
  parentPath._childPath0 = IN_MAP;
  parentPath._childPath1 = paths;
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
  if (!parentPath) return rootPathsCache.get(parent);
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

  let paths = rootPathsCache.get(node);
  if (!paths) rootPathsCache.set(node, (paths = new Map()));

  return paths;
}
