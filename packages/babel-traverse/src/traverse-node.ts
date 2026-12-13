import TraversalContext from "./context.ts";
import type { ExplodedVisitor, TraverseOptions } from "./types.ts";
import { Hub } from "./index.ts";
import NodePath from "./path/index.ts";
import type Scope from "./scope/index.ts";
import type * as t from "@babel/types";
import { VISITOR_KEYS } from "@babel/types";
import { _call, popContext, pushContext, resync } from "./path/context.ts";

function _visitPaths(
  ctx: TraversalContext<any>,
  paths: NodePath<t.Node | null>[],
): boolean {
  // set queue
  ctx.queue = paths;
  ctx._priorityQueue = null;

  // Visited nodes are tracked so that a node re-queued into this queue is
  // not visited twice. Most containers hold a single path, so the set is
  // only created once a second path is visited.
  let visited: Set<t.Node | null> | null = null;
  let firstVisitedNode: t.Node | null = null;
  let stop = false;
  let visitIndex = 0;

  for (; visitIndex < paths.length;) {
    const path = paths[visitIndex];
    visitIndex++;

    resync.call(path);

    if (
      path.contexts.length === 0 ||
      path.contexts[path.contexts.length - 1] !== ctx
    ) {
      // The context might already have been pushed when this path was inserted and queued.
      // If we always re-pushed here, we could get duplicates and risk leaving contexts
      // on the stack after the traversal has completed, which could break things.
      pushContext.call(path, ctx);
    }

    // this path no longer belongs to the tree
    if (path.key === null) continue;

    // ensure we don't visit the same node twice
    const { node } = path;
    if (visited === null && visitIndex === 1) {
      firstVisitedNode = node;
    } else {
      if (visited === null) {
        visited = new Set();
        if (firstVisitedNode) visited.add(firstVisitedNode);
      }
      if (visited.has(node)) continue;
      if (node) visited.add(node);
    }

    if (_visit(ctx, path)) {
      stop = true;
      break;
    }

    // Filled by visitors, through `maybeQueue`
    const priorityQueue = ctx._priorityQueue as
      NodePath<t.Node | null>[] | null | undefined;
    if (priorityQueue != null && priorityQueue.length > 0) {
      stop = _visitPaths(ctx, priorityQueue);
      ctx._priorityQueue = null;
      ctx.queue = paths;
      if (stop) break;
    }
  }

  // pop contexts
  for (let i = 0; i < visitIndex; i++) {
    popContext.call(paths[i]);
  }

  // clear queue
  ctx.queue = null;

  return stop;
}

function _visit(ctx: TraversalContext, path: NodePath<t.Node | null>) {
  const node = path.node;
  if (!node) {
    return false;
  }
  const opts = ctx.opts;

  const denylist = opts.denylist;
  if (denylist?.includes(node.type)) {
    return false;
  }

  if (opts.shouldSkip?.(path)) {
    return false;
  }

  // Note: We need to check "this.shouldSkip" first because
  // another visitor can set it to true. Usually .shouldSkip is false
  // before calling the enter visitor, but it can be true in case of
  // a requeued node (e.g. by .replaceWith()) that is then marked
  // with .skip().
  if (path.shouldSkip) return path.shouldStop;

  if (_call.call(path, opts.enter)) return path.shouldStop;
  if (path.node) {
    if (_call.call(path, opts[node.type]?.enter)) return path.shouldStop;
  }

  path.shouldStop = traverseNode(
    path.node,
    opts,
    path.scope,
    ctx.state,
    path,
    path.skipKeys,
  );

  if (path.node) {
    if (_call.call(path, opts.exit)) return path.shouldStop;
  }
  if (path.node) {
    _call.call(path, opts[node.type]?.exit);
  }

  return path.shouldStop;
}

/**
 * Traverse the children of given node
 * @param {Node} node
 * @param {TraverseOptions} opts The traverse options used to create a new traversal context
 * @param {scope} scope A traversal scope used to create a new traversal context. When opts.noScope is true, scope should not be provided
 * @param {any} state A user data storage provided as the second callback argument for traversal visitors
 * @param {NodePath} path A NodePath of given node
 * @param {Record<string, boolean>} skipKeys A map from key names to whether that should be skipped during traversal. The skipKeys are applied to every descendants
 * @param {boolean} visitSelf Whether to visit the given node itself
 * @returns {boolean} Whether the traversal stops early
 */
export function traverseNode<S = unknown>(
  node: t.Node,
  opts: TraverseOptions & ExplodedVisitor<S>,
  scope?: Scope | null,
  state?: S,
  path?: NodePath,
  skipKeys?: Record<string, boolean> | null,
  visitSelf?: boolean,
) {
  const keys = VISITOR_KEYS[node.type];
  if (!keys?.length) return false;

  if (visitSelf) {
    if (skipKeys?.[path!.parentKey]) return false;
    return _visitPaths(new TraversalContext(opts, state!), [path!]);
  }

  const hub =
    path == null
      ? node.type === "Program" || node.type === "File"
        ? new Hub()
        : undefined
      : path.hub;

  // The context and the queue are created for the first child, since many
  // nodes have none (e.g. identifiers). The queue array is reused for every
  // key: it is no longer used once its paths have been visited.
  let ctx: TraversalContext<S> | null = null;
  let queue: NodePath<t.Node | null>[] | null = null;

  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (skipKeys?.[key]) continue;
    // @ts-expect-error key must present in node
    const prop = node[key];
    if (!prop) continue;

    const isList = Array.isArray(prop);
    if (isList && !prop.length) continue;

    if (ctx === null) {
      ctx = new TraversalContext<S>(opts, state as S);
      queue = [];
    } else {
      queue!.length = 0;
    }

    if (isList) {
      for (let j = 0; j < prop.length; j++) {
        queue!.push(NodePath._get(hub, path, node, prop, key, j));
      }
    } else {
      queue!.push(NodePath._get(hub, path, node, node, null, key));
    }
    if (_visitPaths(ctx, queue!)) return true;
  }

  return false;
}
