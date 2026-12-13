// This file contains methods responsible for maintaining a TraversalContext.

import {
  REMOVED,
  SHOULD_SKIP,
  SHOULD_STOP,
  OWN_STATE_OR_OPTS,
  getOwnScope,
} from "./index.ts";
import type TraversalContext from "../context.ts";
import type NodePath from "./index.ts";
import * as t from "@babel/types";

const { Scopable, Pattern, Function: FunctionTypes } = t.FLIPPED_ALIAS_KEYS;
const functionTypes = new Set<string>(FunctionTypes);

// Whether nodes of a type are scopes, by `isScopePath`
const SCOPE = 1;
// a block, except as the body of a function or a catch clause
const BLOCK = 2;
// a pattern, only as a parameter of a function or a catch clause
const PATTERN = 3;
// Placeholders match some aliases depending on their `expectedNode`
const PLACEHOLDER = 4;
const scopeKinds = new Map<string, number>();
for (const type of Scopable) scopeKinds.set(type, SCOPE);
scopeKinds.set("BlockStatement", BLOCK);
for (const type of Pattern) scopeKinds.set(type, PATTERN);
scopeKinds.set("Placeholder", PLACEHOLDER);

/**
 * Equivalent to `path.isScope()`, with fewer calls: this runs for every
 * visited path.
 */
export function isScopePath(path: NodePath<t.Node | null>): boolean {
  const { node } = path;
  if (node == null) return false;
  const kind = scopeKinds.get(node.type);
  if (kind === undefined) return false;
  if (kind === SCOPE) return true;
  if (kind === PLACEHOLDER) return path.isScope();
  const { parent } = path;
  if (parent == null) return kind === BLOCK;
  const parentType = parent.type;
  if (parentType === "Placeholder") return path.isScope();
  // The body or the parameters of a function or a catch clause
  const inFunction =
    functionTypes.has(parentType) || parentType === "CatchClause";
  return kind === BLOCK ? !inFunction : inFunction;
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
    if (this._traverseFlags & (SHOULD_SKIP | SHOULD_STOP | REMOVED)) {
      return true;
    }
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

/**
 * Set the scope of the path, during a crawl. Returns whether the path is a
 * scope.
 */
export function _forceSetScope(this: NodePath): boolean {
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

  const isScope = isScopePath(this);
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
  this.scope = isScope ? getOwnScope(this) : target!;
  this.scope?.init();
  return isScope;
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
  // `this.state` and `this.opts` are read from the context
  if (context) {
    if (this._traverseFlags & OWN_STATE_OR_OPTS) {
      delete this.state;
      // @ts-expect-error They are accessors on the prototype
      delete this.opts;
    }
    // this.shouldSkip = false; this.shouldStop = false; this.removed = false;
    this._traverseFlags = 0;
    this.context = context as TraversalContext;
  } else {
    this._traverseFlags &= OWN_STATE_OR_OPTS;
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

// A path is usually visited in one context at a time, so `path._contexts`
// holds the stack of contexts as `undefined` when it is empty, as the context
// itself when it has one, and as an array otherwise. `path.contexts` turns it
// into an array, kept from then on, so that it stays the live stack.

export function getContexts(this: {
  _contexts: NodePath["_contexts"];
}): TraversalContext[] {
  const contexts = this._contexts;
  if (Array.isArray(contexts)) return contexts;
  return (this._contexts = contexts === undefined ? [] : [contexts]);
}

export function setContexts(
  this: { _contexts: NodePath["_contexts"] },
  contexts: TraversalContext[],
) {
  this._contexts = contexts;
}

/**
 * The last context pushed to the path, or `undefined`
 */
export function getTopContext(
  path: NodePath<t.Node | null>,
): TraversalContext | undefined {
  const contexts = path._contexts;
  if (Array.isArray(contexts)) return contexts[contexts.length - 1];
  return contexts;
}

function hasContexts(path: NodePath<t.Node | null>): boolean {
  const contexts = path._contexts;
  if (Array.isArray(contexts)) return contexts.length > 0;
  return contexts !== undefined;
}

export function popContext(this: NodePath<t.Node | null>) {
  const contexts = this._contexts;
  let top;
  if (Array.isArray(contexts)) {
    contexts.pop();
    top = contexts[contexts.length - 1];
  } else {
    this._contexts = undefined;
  }
  this.setContext(top);
}

export function pushContext(
  this: NodePath<t.Node | null>,
  context: TraversalContext,
) {
  const contexts = this._contexts;
  if (contexts === undefined) {
    this._contexts = context;
  } else if (Array.isArray(contexts)) {
    contexts.push(context);
  } else {
    this._contexts = [contexts, context];
  }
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
  const contexts = this._contexts;
  if (Array.isArray(contexts)) {
    for (const context of contexts) {
      context.maybeQueue(pathToQueue);
    }
  } else {
    contexts?.maybeQueue(pathToQueue);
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
  while (!hasContexts(path)) {
    const parentPath = path.parentPath;
    if (!parentPath) break;
    path = parentPath;
  }
  return path.contexts;
}
