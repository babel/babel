// This file contains methods responsible for maintaining a TraversalContext.

import { SHOULD_SKIP, SHOULD_STOP } from "./index.ts";
import type TraversalContext from "../context.ts";
import type NodePath from "./index.ts";
import type { ExplodedVisitor, TraverseOptions } from "../types.ts";
import * as t from "@babel/types";

const { Scopable, Pattern, Function: FunctionTypes } = t.FLIPPED_ALIAS_KEYS;
const scopableTypes = new Set<string>(Scopable);
const patternTypes = new Set<string>(Pattern);
const functionTypes = new Set<string>(FunctionTypes);

/**
 * Equivalent to `path.isScope()`, with fewer calls: this runs for every
 * visited path.
 */
export function isScopePath(path: NodePath<t.Node | null>): boolean {
  const { node, parent } = path;
  if (node == null) return false;
  const { type } = node;
  // Placeholders match some aliases depending on their `expectedNode`
  if (type === "Placeholder" || parent?.type === "Placeholder") {
    return path.isScope();
  }
  if (type === "BlockStatement" || patternTypes.has(type)) {
    // The body or the parameters of a function or a catch clause
    const inFunction =
      parent != null &&
      (functionTypes.has(parent.type) || parent.type === "CatchClause");
    return type === "BlockStatement" ? !inFunction : inFunction;
  }
  return scopableTypes.has(type);
}

export function _call(this: NodePath, fns?: Function[]): boolean {
  if (!fns) return false;

  for (const fn of fns) {
    if (!fn) continue;

    const node = this.node;
    if (!node) return true;

    const ret = fn.call(this.state, this, this.state);
    if (ret && typeof ret === "object" && typeof ret.then === "function") {
      throw new Error(
        `You appear to be using a plugin with an async traversal visitor, ` +
          `which your current version of Babel does not support. ` +
          `If you're using a published plugin, you may need to upgrade ` +
          `your @babel/core version.`,
      );
    }
    if (ret) {
      throw new Error(`Unexpected return value from visitor method ${fn}`);
    }

    // node has been replaced, it will have been requeued
    if (this.node !== node) return true;

    // this.shouldSkip || this.shouldStop || this.removed
    if (this._traverseFlags > 0) return true;
  }

  return false;
}

export function isDenylisted(this: NodePath): boolean {
  return !!this.opts.denylist?.includes(this.node.type);
}

export function skip(this: NodePath) {
  this.shouldSkip = true;
}

export function skipKey(this: NodePath, key: string) {
  if (this.skipKeys == null) {
    this.skipKeys = {};
  }
  this.skipKeys[key] = true;
}

export function stop(this: NodePath) {
  // this.shouldSkip = true; this.shouldStop = true;
  this._traverseFlags |= SHOULD_SKIP | SHOULD_STOP;
}

export function _forceSetScope(this: NodePath) {
  let path = this.parentPath;

  if (
    // Skip method scope if is computed method key or decorator expression
    ((this.key === "key" || this.listKey === "decorators") &&
      path.isMethod()) ||
    // Skip switch scope if for discriminant (`x` in `switch (x) {}`).
    (this.key === "discriminant" && path.isSwitchStatement())
  ) {
    path = path.parentPath;
  }

  let target;
  while (path && !target) {
    target = path.scope;
    path = path.parentPath;
  }

  // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
  this.scope = this.getScope(target!);
  this.scope?.init();
}

export function setScope(this: NodePath<t.Node | null>) {
  if (this.opts?.noScope) return;

  let path = this.parentPath;

  if (
    // Skip method scope if is computed method key or decorator expression
    ((this.key === "key" || this.listKey === "decorators") &&
      path.isMethod()) ||
    // Skip switch scope if for discriminant (`x` in `switch (x) {}`).
    (this.key === "discriminant" && path.isSwitchStatement())
  ) {
    path = path.parentPath;
  }

  let target;
  while (path && !target) {
    if (path.opts?.noScope) return;

    target = path.scope;
    path = path.parentPath;
  }

  // @ts-expect-error getScope does not accept NodePath<null> as this
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
  this.scope = this.getScope(target!);
  this.scope?.init();
}

export function setContext<S = unknown>(
  this: NodePath<t.Node | null>,
  context?: TraversalContext<S>,
) {
  if (this.skipKeys != null) {
    this.skipKeys = {};
  }
  // this.shouldSkip = false; this.shouldStop = false; this.removed = false;
  this._traverseFlags = 0;

  if (context) {
    this.context = context as TraversalContext;
    this.state = context.state;
    // Discard the S type parameter from context.opts
    this.opts = context.opts as TraverseOptions & ExplodedVisitor<unknown>;
  }

  setScope.call(this);

  return this;
}

/**
 * Here we resync the node paths `key` and `container`. If they've changed according
 * to what we have stored internally then we attempt to resync by crawling and looking
 * for the new values.
 */

export function resync(this: NodePath<t.Node | null>) {
  if (this.removed) return;

  if (this.parentPath) {
    this.parent = this.parentPath.node;
  }

  if (this.parent && this.inList) {
    // @ts-expect-error this.listKey should present in this.parent
    const newContainer = this.parent[this.listKey] as t.Node;
    if (this.container !== newContainer) {
      // container is out of sync. this is likely the result of it being reassigned
      this.container = newContainer || null;
    }
  }

  if (
    this.container &&
    this.node !== this.container[this.key as keyof typeof this.container]
  ) {
    // grrr, path key is out of sync. this is likely due to a modification to the AST
    // not done through our path APIs

    let key: string | number = -1;
    if (Array.isArray(this.container)) {
      key = this.container.indexOf(this.node!);
    } else {
      for (key of Object.keys(this.container)) {
        if (this.container[key as keyof typeof this.container] === this.node) {
          break;
        }
      }
    }
    if (key === -1) {
      // ¯\_(ツ)_/¯ who knows where it's gone lol
      this.key = null;
    } else {
      _setKey.call(this, key);
    }
  }
}

export function popContext(this: NodePath<t.Node | null>) {
  this.contexts.pop();
  if (this.contexts.length > 0) {
    this.setContext(this.contexts[this.contexts.length - 1]);
  } else {
    this.setContext(undefined);
  }
}

export function pushContext(
  this: NodePath<t.Node | null>,
  context: TraversalContext,
) {
  this.contexts.push(context);
  this.setContext(context);
}

export function setup(
  this: NodePath,
  parentPath: NodePath | undefined | null,
  container: t.Node | t.Node[],
  listKey: string | undefined | null,
  key: string | number,
) {
  this.listKey = listKey;
  this.container = container;

  this.parentPath = parentPath || this.parentPath;
  _setKey.call(this, key);
}

function _setKey(this: NodePath<t.Node | null>, key: string | number) {
  this.key = key;
  this.node =
    // @ts-expect-error this.key must present in this.container
    this.container[this.key];
  this.type = this.node?.type ?? null;
}

export function requeue(this: NodePath<t.Node | null>, pathToQueue = this) {
  if (pathToQueue.removed) return;

  // If a path is skipped, and then replaced with a
  // new one, the new one shouldn't probably be skipped.

  pathToQueue.shouldSkip = false;

  // TODO(loganfsmyth): This should be switched back to queue in parent contexts
  // automatically once #2892 and #4135 have been resolved. See #4140.
  // let contexts = this._getQueueContexts();
  const contexts = this.contexts;

  for (const context of contexts) {
    context.maybeQueue(pathToQueue);
  }
}

export function requeueComputedKeyAndDecorators(
  this: NodePath<t.Method | t.Property>,
) {
  const { context, node } = this;
  if (!t.isPrivate(node) && node.computed) {
    context.maybeQueue(this.get("key"));
  }
  if (node.decorators) {
    for (const decorator of this.get("decorators")) {
      context.maybeQueue(decorator);
    }
  }
}

export function _getQueueContexts(this: NodePath<t.Node | null>) {
  let path = this;
  let contexts = this.contexts;
  while (!contexts.length) {
    path = path.parentPath;
    if (!path) break;
    contexts = path.contexts;
  }
  return contexts;
}
