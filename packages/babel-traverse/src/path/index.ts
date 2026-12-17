import type { HubInterface } from "../hub.ts";
import type TraversalContext from "../context.ts";
import * as virtualTypes from "./lib/virtual-types.ts";
import { createDebug } from "obug";
import traverse from "../index.ts";
import type {
  Visitor,
  VisitorProp,
  TraverseOptions,
  ExplodedVisitor,
} from "../types.ts";
import Scope from "../scope/index.ts";
import { validate } from "@babel/types";
import * as t from "@babel/types";
import * as cache from "../cache.ts";
import generator from "@babel/generator";

// NodePath is split across many files.
import * as NodePath_ancestry from "./ancestry.ts";
import * as NodePath_inference from "./inference/index.ts";
import * as NodePath_replacement from "./replacement.ts";
import * as NodePath_evaluation from "./evaluation.ts";
import * as NodePath_conversion from "./conversion.ts";
import * as NodePath_introspection from "./introspection.ts";
import * as NodePath_context from "./context.ts";
import * as NodePath_removal from "./removal.ts";
import * as NodePath_modification from "./modification.ts";
import * as NodePath_family from "./family.ts";
import * as NodePath_comments from "./comments.ts";
import * as NodePath_virtual_types_validator from "./lib/virtual-types-validator.ts";
import type { NodePathAssertions } from "./generated/asserts.d.ts";
import type { NodePathValidators } from "./generated/validators.d.ts";
import { isScopePath } from "./context.ts";

const debug = createDebug("babel");

export const REMOVED = 1 << 0;
export const SHOULD_STOP = 1 << 1;
export const SHOULD_SKIP = 1 << 2;
// `path.state` or `path.opts` was assigned: `setContext` removes the own
// properties, as it overwrote the values before they were accessors
export const OWN_STATE_OR_OPTS = 1 << 3;

declare const bit: import("../../../../scripts/babel-plugin-bit-decorator/types.d.ts").BitDecorator<
  NodePath_Final<t.Node>
>;

// `[NodePath_Final<U>]` rather than `[NodePath_Final<T>]`: when `T` is the type
// parameter of a call such as `[path] = path.insertBefore(node)`, TypeScript
// also infers `T` from the contextual return type, and inferring through
// `NodePath_Final<T>` is very expensive. Nothing is inferred to `U`, and `T` is
// inferred from the arguments anyway.
export type NodePaths<T extends t.Node | t.Node[]> = T extends t.Node[]
  ? { [K in keyof T]: NodePath_Final<Extract<T[K], t.Node>> }
  : T extends infer U extends t.Node
    ? [NodePath_Final<U>]
    : never;

export type NodeListType<N, K extends keyof N> = N[K] extends (infer P extends
  t.Node)[]
  ? P
  : never;

export type NodeOrNodeList<T extends t.Node> = T | NodeList<T>;

export type NodeList<T extends t.Node> = T[] | [T, ...T[]];

/**
 * The scope of `path`, a scope path: like `new Scope(path)`, without
 * allocating a Scope when the path keeps its scope.
 */
export function getOwnScope(path: NodePath_Final): Scope {
  const cached = cache.scope.get(path.node);
  if (cached?.path === path) return cached;
  return new Scope(path as NodePath_Final<t.Scopable | t.Pattern>);
}

function defineOwn(path: object, key: string, value: unknown) {
  Object.defineProperty(path, key, {
    value,
    writable: true,
    enumerable: true,
    configurable: true,
  });
}

const NodePath_Final = class NodePath {
  constructor(hub: HubInterface | undefined, parent: t.Node) {
    this.parent = parent;
    this.hub = hub!;

    // @ts-expect-error Set it in setContext
    this.context = null;
    // @ts-expect-error Set it in setContext
    this.scope = null;
  }

  declare parent: t.Node;
  declare hub: HubInterface;
  // TraversalContext is configured by setContext
  declare context: TraversalContext;
  declare scope: Scope;

  /** See `getContexts` in context.ts */
  _contexts: TraversalContext | TraversalContext[] | undefined = undefined;
  /**
   * @deprecated The stack of traversal contexts of the path is internal to
   * `@babel/traverse`.
   */
  get contexts(): TraversalContext[] {
    return NodePath_context.getContexts.call(this);
  }
  set contexts(contexts: TraversalContext[]) {
    NodePath_context.setContexts.call(this, contexts);
  }
  // `state` and `opts` are those of the context: they are accessors rather
  // than fields, to keep paths small. Assigning them shadows the accessor.
  get state(): any {
    const { context } = this;
    return context ? context.state : null;
  }
  set state(state: any) {
    this._traverseFlags |= OWN_STATE_OR_OPTS;
    defineOwn(this, "state", state);
  }
  // `data` and `skipKeys` are rarely set: they are own properties once
  // assigned, and `null` before.
  get data(): Record<string | symbol, unknown> | null {
    return null;
  }
  set data(data: Record<string | symbol, unknown> | null) {
    defineOwn(this, "data", data);
  }
  get skipKeys(): Record<string, boolean> | null {
    return null;
  }
  set skipKeys(skipKeys: Record<string, boolean> | null) {
    defineOwn(this, "skipKeys", skipKeys);
  }
  get opts(): TraverseOptions & ExplodedVisitor {
    return this.context?.opts;
  }
  set opts(opts: TraverseOptions & ExplodedVisitor) {
    this._traverseFlags |= OWN_STATE_OR_OPTS;
    defineOwn(this, "opts", opts);
  }

  @bit.storage _traverseFlags: number = 0;
  @bit(REMOVED) accessor removed = false;
  @bit(SHOULD_STOP) accessor shouldStop = false;
  @bit(SHOULD_SKIP) accessor shouldSkip = false;

  parentPath: NodePath_Final | null = null;
  container: t.Node | t.Node[] | null = null;
  listKey: string | null | undefined = null;
  key: string | number | null = null;
  node: t.Node | null = null;
  type: t.Node["type"] | null = null;
  // The cached paths of the children: see getCachedPath in cache.ts
  _childPath0: NodePath_Final | cache.InMap | undefined = undefined;
  _childPath1: NodePath_Final | Map<t.Node, NodePath_Final> | undefined =
    undefined;

  static get({
    hub,
    parentPath,
    parent,
    container,
    listKey,
    key,
  }: {
    hub?: HubInterface;
    parentPath: NodePath_Final | null | undefined;
    parent: t.Node;
    container: t.Node | t.Node[];
    listKey?: string | null;
    key: string | number;
  }): NodePath_Final {
    return NodePath._get(hub, parentPath, parent, container, listKey, key);
  }

  // Positional variant of `get`, used by the traversal itself to avoid
  // allocating an options object for every visited node.
  static _get(
    hub: HubInterface | undefined,
    parentPath: NodePath_Final | null | undefined,
    parent: t.Node,
    container: t.Node | t.Node[],
    listKey: string | null | undefined,
    key: string | number,
  ): NodePath_Final {
    if (!hub && parentPath) {
      hub = parentPath.hub;
    }

    if (!parent) {
      throw new Error("To get a node path the parent needs to exist");
    }

    const targetNode =
      // @ts-expect-error key must present in container
      container[key];

    let path = targetNode
      ? cache.getCachedPath(parent, parentPath, targetNode)
      : undefined;
    if (!path) {
      path = new NodePath(hub, parent) as NodePath_Final;
      if (targetNode) cache.addCachedPath(parent, parentPath, targetNode, path);
    }

    // Also done for the moved body in `ensureBlock` (conversion.ts): keep them
    // in sync
    path.listKey = listKey;
    path.container = container;
    if (parentPath) path.parentPath = parentPath;
    path.key = key;
    path.node = targetNode;
    path.type = targetNode?.type ?? null;

    return path;
  }

  getScope(this: NodePath_Final, scope: Scope): Scope {
    return isScopePath(this) ? getOwnScope(this) : scope;
  }

  setData<T>(key: string | symbol, val: T): T {
    if (this.data == null) {
      this.data = Object.create(null);
    }
    return (this.data![key] = val);
  }

  getData(key: string | symbol, def?: any): any {
    if (this.data == null) {
      this.data = Object.create(null);
    }
    let val = this.data![key];
    if (val === undefined && def !== undefined) val = this.data![key] = def;
    return val;
  }

  hasNode(): boolean {
    return this.node != null;
  }

  buildCodeFrameError(
    msg: string,
    Error: new () => Error = SyntaxError,
  ): Error {
    return this.hub.buildError(this.node!, msg, Error);
  }

  traverse<S, T extends object>(
    this: NodePath_Final,
    visitor: {
      [P in keyof T]: VisitorProp<S, P & string>;
    },
    state: S,
  ): void;
  traverse<T extends object>(
    this: NodePath_Final,
    visitor: {
      [P in keyof T]: VisitorProp<any, P & string>;
    },
  ): void;
  traverse<S>(
    this: NodePath_Final,
    visitor: TraverseOptions & Visitor<S>,
    state: S,
  ): void;
  traverse(this: NodePath_Final, visitor: TraverseOptions & Visitor<any>): void;
  traverse(this: NodePath_Final, visitor: any, state?: any) {
    traverse(this.node, visitor, this.scope, state, this);
  }

  set(key: string, node: any) {
    validate(this.node, key, node);
    // @ts-expect-error key must present in this.node
    this.node[key] = node;
  }

  getPathLocation(this: NodePath_Final<t.Node | null>): string {
    const parts = [];
    let path: NodePath_Final<t.Node | null> = this;
    do {
      let key = path.key;
      if (path.inList) key = `${path.listKey}[${key}]`;
      parts.unshift(key);
    } while ((path = path.parentPath));
    return parts.join(".");
  }

  debug(this: NodePath_Final<t.Node | null>, message: string) {
    if (!debug.enabled) return;
    debug(`${this.getPathLocation()} ${this.type}: ${message}`);
  }

  toString() {
    return generator(this.node!).code;
  }

  get inList() {
    return !!this.listKey;
  }

  set inList(inList) {
    if (!inList) {
      this.listKey = null;
    }
    // ignore inList = true as it should depend on `listKey`
  }

  get parentKey(): string {
    return (this.listKey || this.key) as string;
  }
};

const methods = {
  // NodePath_ancestry
  findParent: NodePath_ancestry.findParent,
  find: NodePath_ancestry.find,
  getFunctionParent: NodePath_ancestry.getFunctionParent,
  getStatementParent: NodePath_ancestry.getStatementParent,
  getEarliestCommonAncestorFrom:
    NodePath_ancestry.getEarliestCommonAncestorFrom,
  getDeepestCommonAncestorFrom: NodePath_ancestry.getDeepestCommonAncestorFrom,
  getAncestry: NodePath_ancestry.getAncestry,
  isAncestor: NodePath_ancestry.isAncestor,
  isDescendant: NodePath_ancestry.isDescendant,
  inType: NodePath_ancestry.inType,

  // NodePath_inference
  getTypeAnnotation: NodePath_inference.getTypeAnnotation,
  isBaseType: NodePath_inference.isBaseType,
  couldBeBaseType: NodePath_inference.couldBeBaseType,
  baseTypeStrictlyMatches: NodePath_inference.baseTypeStrictlyMatches,
  isGenericType: NodePath_inference.isGenericType,

  // NodePath_replacement
  replaceWithMultiple: NodePath_replacement.replaceWithMultiple,
  replaceWithSourceString: NodePath_replacement.replaceWithSourceString,
  replaceWith: NodePath_replacement.replaceWith,
  replaceExpressionWithStatements:
    NodePath_replacement.replaceExpressionWithStatements,
  replaceInline: NodePath_replacement.replaceInline,

  // NodePath_evaluation
  evaluateTruthy: NodePath_evaluation.evaluateTruthy,
  evaluate: NodePath_evaluation.evaluate,

  // NodePath_conversion
  ensureBlock: NodePath_conversion.ensureBlock,
  unwrapFunctionEnvironment: NodePath_conversion.unwrapFunctionEnvironment,
  arrowFunctionToExpression: NodePath_conversion.arrowFunctionToExpression,
  splitExportDeclaration: NodePath_conversion.splitExportDeclaration,
  ensureFunctionName: NodePath_conversion.ensureFunctionName,

  // NodePath_introspection
  matchesPattern: NodePath_introspection.matchesPattern,
  isStatic: NodePath_introspection.isStatic,
  isNodeType: NodePath_introspection.isNodeType,
  canHaveVariableDeclarationOrExpression:
    NodePath_introspection.canHaveVariableDeclarationOrExpression,
  canSwapBetweenExpressionAndStatement:
    NodePath_introspection.canSwapBetweenExpressionAndStatement,
  isCompletionRecord: NodePath_introspection.isCompletionRecord,
  isStatementOrBlock: NodePath_introspection.isStatementOrBlock,
  referencesImport: NodePath_introspection.referencesImport,
  getSource: NodePath_introspection.getSource,
  willIMaybeExecuteBefore: NodePath_introspection.willIMaybeExecuteBefore,
  _guessExecutionStatusRelativeTo:
    NodePath_introspection._guessExecutionStatusRelativeTo,
  resolve: NodePath_introspection.resolve,
  isConstantExpression: NodePath_introspection.isConstantExpression,
  isInStrictMode: NodePath_introspection.isInStrictMode,

  // NodePath_context
  isDenylisted: NodePath_context.isDenylisted,
  skip: NodePath_context.skip,
  skipKey: NodePath_context.skipKey,
  stop: NodePath_context.stop,
  setContext: NodePath_context.setContext,
  requeue: NodePath_context.requeue,
  requeueComputedKeyAndDecorators:
    NodePath_context.requeueComputedKeyAndDecorators,

  // NodePath_removal
  remove: NodePath_removal.remove,

  // NodePath_modification
  insertBefore: NodePath_modification.insertBefore,
  insertAfter: NodePath_modification.insertAfter,
  unshiftContainer: NodePath_modification.unshiftContainer,
  pushContainer: NodePath_modification.pushContainer,

  // NodePath_family
  getOpposite: NodePath_family.getOpposite,
  getCompletionRecords: NodePath_family.getCompletionRecords,
  getSibling: NodePath_family.getSibling,
  getPrevSibling: NodePath_family.getPrevSibling,
  getNextSibling: NodePath_family.getNextSibling,
  getAllNextSiblings: NodePath_family.getAllNextSiblings,
  getAllPrevSiblings: NodePath_family.getAllPrevSiblings,
  get: NodePath_family.get,
  getAssignmentIdentifiers: NodePath_family.getAssignmentIdentifiers,
  getBindingIdentifiers: NodePath_family.getBindingIdentifiers,
  getOuterBindingIdentifiers: NodePath_family.getOuterBindingIdentifiers,
  getBindingIdentifierPaths: NodePath_family.getBindingIdentifierPaths,
  getOuterBindingIdentifierPaths:
    NodePath_family.getOuterBindingIdentifierPaths,

  // NodePath_comments
  shareCommentsWithSiblings: NodePath_comments.shareCommentsWithSiblings,
  addComment: NodePath_comments.addComment,
  addComments: NodePath_comments.addComments,
};

Object.assign(NodePath_Final.prototype, methods);

// we can not use `import { TYPES } from "@babel/types"` here
// because the transformNamedBabelTypesImportToDestructuring plugin in babel.config.js
// does not offer live bindings for `TYPES`
// we can change to `import { TYPES }` when we are publishing ES modules only
for (const type of t.TYPES) {
  const typeKey = `is${type}`;
  // @ts-expect-error typeKey must present in t
  const fn = t[typeKey];
  // @ts-expect-error augmenting NodePath prototype
  NodePath_Final.prototype[typeKey] = function (opts: any) {
    return fn(this.node, opts);
  };

  // @ts-expect-error augmenting NodePath prototype
  NodePath_Final.prototype[`assert${type}`] = function (opts: any) {
    if (!fn(this.node, opts)) {
      throw new TypeError(`Expected node path of type ${type}`);
    }
  };
}

// Register virtual types validators after base types validators
Object.assign(NodePath_Final.prototype, NodePath_virtual_types_validator);

for (const type of Object.keys(virtualTypes) as (keyof typeof virtualTypes)[]) {
  if (type.startsWith("_")) continue;
  if (!t.TYPES.includes(type)) t.TYPES.push(type);
}

interface NodePathOverwrites {
  // We need to re-define these predicate and assertion
  // methods here, because we cannot refine `this` in
  // a function declaration.
  // See https://github.com/microsoft/TypeScript/issues/38150

  /**
   * NOTE: This assertion doesn't narrow the type on unions of
   * NodePaths, due to https://github.com/microsoft/TypeScript/issues/44212
   *
   * @see ./conversion.ts for implementation.
   */
  ensureBlock(
    this: NodePath_Final,
  ): asserts this is NodePath_Final<
    (
      t.Loop | t.WithStatement | t.Function | t.LabeledStatement | t.CatchClause
    ) & { body: t.BlockStatement }
  >;
  /**
   * @see ./introspection.ts for implementation.
   */
  isStatementOrBlock(
    this: NodePath_Final<t.Node | null>,
  ): this is NodePath_Final<t.Statement | t.Block>;
}

type NodePathMixins = Omit<typeof methods, keyof NodePathOverwrites>;

interface NodePath<
  N extends t.Node | null,
  T extends t.Node["type"] | null = N extends null
    ? null
    : NonNullable<N>["type"],
  P extends t.Node = T extends null
    ? t.Node
    : NonNullable<t.ParentMaps[NonNullable<T>]> extends infer U extends t.Node
      ? U
      : never,
>
  extends
    InstanceType<typeof NodePath_Final>,
    NodePathAssertions,
    NodePathValidators,
    NodePathMixins,
    NodePathOverwrites {
  type: T;
  node: N;
  // .parent is only null for File nodes, which are not traversed by @babel/traverse
  // You can technically create a path that contains one, but it's so rare that
  // we can ignore it to avoid having non-null assertions everywhere.
  parent: P;
  parentPath: NodePath_Final<P>;
}

// This trick is necessary so that
// NodePath_Final<A | B> is the same as NodePath_Final<A> | NodePath_Final<B>
type NodePath_Final<T extends t.Node | null = t.Node> = T extends any
  ? NodePath<T>
  : never;

export { NodePath_Final as default, type NodePath as NodePath_Internal };
