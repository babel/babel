import type { NodePath, Scope } from "@babel/traverse";
import {
  arrowFunctionExpression,
  assignmentExpression,
  binaryExpression,
  booleanLiteral,
  buildUndefinedNode,
  callExpression,
  cloneNode,
  conditionalExpression,
  identifier,
  isBooleanLiteral,
  isCallExpression,
  isExpressionStatement,
  isIdentifier,
  isMemberExpression,
  isOptionalMemberExpression,
  isParenthesizedExpression,
  isSequenceExpression,
  isSuper,
  isUnaryExpression,
  logicalExpression,
  memberExpression,
  nullLiteral,
  numericLiteral,
  sequenceExpression,
  thisExpression,
} from "@babel/types";
import type * as t from "@babel/types";
import {
  isTransparentExprWrapper,
  skipTransparentExprWrapperNodes,
} from "@babel/helper-skip-transparent-expression-wrappers";

export type OptionalChain =
  t.OptionalCallExpression | t.OptionalMemberExpression;

export interface OptionalChainAssumptions {
  /**
   * Assume that `document.all` is never used, so that `x == null` is enough
   * to check whether `x` is nullish.
   */
  noDocumentAll: boolean;
  /**
   * Assume that property reads have no side effects, so that they can be
   * repeated instead of being memoised in a temporary variable.
   */
  pureGetters: boolean;
}

export interface TransformOptionalChainOptions {
  /**
   * The path that is replaced with the lowered chain. It defaults to the
   * chain itself, or to its parent when the chain is deleted or assigned to.
   * When the chain is in a parameter default and needs temporary variables,
   * this path is moved into an arrow function that declares them.
   */
  replacementPath?: NodePath<t.Expression>;
  /**
   * The value of the expression when the chain short-circuits. It defaults to
   * `void 0`, or to `false` when the expression is cast to boolean, to
   * `true` when the chain is deleted, or to a `TypeError` when a
   * parenthesized chain is assigned to.
   */
  ifNullish?: t.Expression;
  /**
   * Transforms the fully evaluated chain. It defaults to `.bind`ing the
   * member when it is the callee of a parenthesized call `(a?.b)()` or the
   * tag of a tagged template.
   */
  wrapLast?: (value: t.Expression) => t.Expression;
  /**
   * Only lower the `?.` that `path` depends on, i.e. the nearest one in
   * `path` or below it. The other `?.`s of the chain are kept, so that the
   * output is as small as possible when only `path` must be lowered:
   * `a?.b?.#c?.d` is transformed to
   * `(_a$b = a?.b) == null ? void 0 : _a$b.#c?.d`.
   */
  onlyNearestOptional?: boolean;
}

/**
 * Return the outermost transparent expression wrapper of a given path,
 * otherwise returns path itself.
 * @example
 * const nodePathADotB = NodePath("(a.b as any)").get("expression"); // a.b
 * // returns NodePath("(a.b as any)")
 * findOutermostTransparentParent(nodePathADotB);
 */
export function findOutermostTransparentParent(path: NodePath): NodePath {
  let maybeWrapped = path;
  let { parentPath } = path;
  while (parentPath && isTransparentExprWrapper(parentPath.node)) {
    maybeWrapped = parentPath;
    parentPath = parentPath.parentPath;
  }
  return maybeWrapped;
}

/**
 * Test if a NodePath will be cast to boolean when evaluated.
 * It respects transparent expression wrappers defined in
 * "@babel/helper-skip-transparent-expression-wrappers"
 *
 * @example
 * // returns true
 * const nodePathADotB = NodePath("if (a.b) {}").get("test"); // a.b
 * willPathCastToBoolean(nodePathADotB)
 * @example
 * // returns false
 * willPathCastToBoolean(NodePath("a.b"))
 */
export function willPathCastToBoolean(path: NodePath): boolean {
  const maybeWrapped = findOutermostTransparentParent(path);
  const { node, parentPath } = maybeWrapped;
  if (parentPath.isLogicalExpression()) {
    const { operator, right } = parentPath.node;
    if (
      operator === "&&" ||
      operator === "||" ||
      (operator === "??" && node === right)
    ) {
      return willPathCastToBoolean(parentPath);
    }
  }
  if (parentPath.isSequenceExpression()) {
    const { expressions } = parentPath.node;
    if (expressions[expressions.length - 1] === node) {
      return willPathCastToBoolean(parentPath);
    } else {
      // if it is in the middle of a sequence expression, we don't
      // care the return value so just cast to boolean for smaller
      // output
      return true;
    }
  }
  return (
    parentPath.isConditional({ test: node }) ||
    parentPath.isUnaryExpression({ operator: "!" }) ||
    // @ts-expect-error FIXME: test should allow t.Node
    parentPath.isForStatement({ test: node }) ||
    parentPath.isWhile({ test: node })
  );
}

/**
 * Return the outermost node of the optional chain that `path` belongs to,
 * i.e. the node that short-circuits when any `?.` in the chain is nullish.
 *
 * @example
 * // returns NodePath("a?.b.c")
 * findOptionalChainRoot(NodePath("a?.b.c").get("object")); // a?.b
 */
export function findOptionalChainRoot(
  path: NodePath<OptionalChain>,
): NodePath<OptionalChain> {
  return findOptionalChainEnd(path, false);
}

/**
 * Walk up the optional chain from `path`. When `stopAtOptional` is true,
 * stop below the next link that has a `?.`.
 */
function findOptionalChainEnd(
  path: NodePath<OptionalChain>,
  stopAtOptional: boolean,
): NodePath<OptionalChain> {
  for (;;) {
    const maybeWrapped = findOutermostTransparentParent(path);
    const { parentPath } = maybeWrapped;
    if (
      (parentPath.isOptionalMemberExpression({ object: maybeWrapped.node }) ||
        parentPath.isOptionalCallExpression({ callee: maybeWrapped.node })) &&
      !(stopAtOptional && parentPath.node.optional)
    ) {
      path = parentPath;
    } else {
      return path;
    }
  }
}

/**
 * Return the expression that the optional chain of `path` cannot be
 * separated from: the parent of the chain when it deletes, assigns to, calls
 * or tags it (`delete a?.b`, `a?.b = c`, `(a?.b)()`, `` (a?.b)`` ``),
 * otherwise the outermost transparent expression wrapper of the chain.
 * Moving the chain without that parent to another function would change
 * what is deleted or assigned, or the `this` of the call.
 *
 * @example
 * // returns NodePath("(a?.b.c)()")
 * findOptionalChainContext(NodePath("(a?.b.c)()").get("callee.object"));
 */
export function findOptionalChainContext(
  path: NodePath<OptionalChain>,
): NodePath<t.Expression> {
  const chain = findOutermostTransparentParent(
    findOptionalChainRoot(path),
  ) as NodePath<t.Expression>;
  const { parentPath } = chain;
  if (
    parentPath.isUnaryExpression({ operator: "delete" }) ||
    parentPath.isAssignmentExpression({ left: chain.node }) ||
    parentPath.isCallExpression({ callee: chain.node }) ||
    parentPath.isTaggedTemplateExpression({ tag: chain.node })
  ) {
    return parentPath;
  }
  return chain;
}

/**
 * Test if there are parentheses around `path` or around one of the
 * transparent expression wrappers up to `outermost`.
 */
function isParenthesized(path: NodePath, outermost: NodePath): boolean {
  for (;;) {
    if (
      isParenthesizedExpression(path.node) ||
      path.node.extra?.parenthesized
    ) {
      return true;
    }
    if (path === outermost) return false;
    path = path.parentPath!;
  }
}

/**
 * Test if the value of `path` is discarded, so that `a == null || a.b` can
 * be used instead of `a == null ? void 0 : a.b`.
 */
function isValueIgnored(path: NodePath): boolean {
  const maybeWrapped = findOutermostTransparentParent(path);
  const { parent, node } = maybeWrapped;
  if (isExpressionStatement(parent)) {
    return !maybeWrapped.isCompletionRecord();
  }
  if (isSequenceExpression(parent)) {
    const { expressions } = parent;
    return expressions[expressions.length - 1] !== node;
  }
  return false;
}

function isSimpleMemberExpression(
  expression: t.Expression | t.Super,
): expression is t.Identifier | t.Super | t.MemberExpression {
  expression = skipTransparentExprWrapperNodes(expression);
  return (
    isIdentifier(expression) ||
    isSuper(expression) ||
    (isMemberExpression(expression) &&
      !expression.computed &&
      isSimpleMemberExpression(expression.object))
  );
}

/**
 * Like `scope.isStatic`, but also accepts all the bindings. Reassigned
 * bindings and imports (which the exporting module might reassign) can change
 * value, but no code can run between the nullish check of an optional chain
 * and the following access, so it's safe to read them twice there.
 * Reading an undeclared global might trigger a getter on `globalThis`, so we
 * only read it twice with the `pureGetters` assumption.
 *
 * Do not use this for the `this` context of calls: `a.b?.()` evaluates the `b`
 * getter between the two reads of `a`.
 */
function isStaticForNullishCheck(
  scope: Scope,
  node: t.Node,
  pureGetters: boolean,
) {
  if (isIdentifier(node)) {
    return pureGetters || scope.hasBinding(node.name);
  }
  return scope.isStatic(node);
}

/**
 * Like `scope.generateUidIdentifierBasedOnNode`, but the name is not based on
 * the helper calls that another transform has generated in the object/callee
 * spine of `node`, nor on what is inside them. A generated call has no `loc`,
 * or it has the `loc` of the node that it replaced but a callee without one.
 * For example, when the private field access in `o.#a?.b()` has already been
 * compiled, the callee of `?.()` is named `_b` rather than
 * `_classPrivateFieldGet2` after the helper call.
 *
 * Generated members are still used for the name: the `super.a` of
 * `super.a?.b` may have been compiled to `_Foo.prototype.a`.
 */
function generateUidIdentifierBasedOnSource(
  scope: Scope,
  node: t.Expression,
): t.Identifier {
  const spine: (
    | t.MemberExpression
    | t.OptionalMemberExpression
    | t.CallExpression
    | t.OptionalCallExpression
  )[] = [];
  let current: t.Node = node;
  for (;;) {
    let next: t.Node;
    let isCall: boolean;
    if (
      current.type === "MemberExpression" ||
      current.type === "OptionalMemberExpression"
    ) {
      next = current.object;
      isCall = false;
    } else if (
      current.type === "CallExpression" ||
      current.type === "OptionalCallExpression"
    ) {
      next = current.callee;
      isCall = true;
    } else {
      return scope.generateUidIdentifierBasedOnNode(node);
    }
    if (
      isCall
        ? // A helper call, like `_classPrivateFieldGet(_a, o)`
          !current.loc || !next.loc
        : // A member of a generated call, like the `._` of
          // `_assertClassBrand(...)._`, is part of what was generated
          !next.loc &&
          (next.type === "CallExpression" ||
            next.type === "OptionalCallExpression")
    ) {
      break;
    }
    spine.push(current);
    current = next;
  }
  // Name `node` as if the generated part was `null`, which has no name
  let named: t.Expression = nullLiteral();
  for (let i = spine.length - 1; i >= 0; i--) {
    const link = spine[i];
    named =
      link.type === "MemberExpression" ||
      link.type === "OptionalMemberExpression"
        ? { ...link, object: named }
        : { ...link, callee: named };
  }
  return scope.generateUidIdentifierBasedOnNode(named);
}

/**
 * Where the temporary variables of a chain that is being lowered are
 * declared, and whether they can be avoided by evaluating a getter again.
 */
interface Temporaries {
  scope: Scope;
  pureGetters: boolean;
  /**
   * The temporary variables of a chain in a parameter default, which are
   * declared by `declareTemporaries` once the chain has been lowered. Other
   * chains declare them in `scope` right away.
   */
  deferred: t.Identifier[] | null;
}

/**
 * Create a temporary variable to memoise `node` in.
 */
function memoise(temps: Temporaries, node: t.Expression): t.Identifier {
  const id = generateUidIdentifierBasedOnSource(temps.scope, node);
  if (temps.deferred) {
    temps.deferred.push(id);
  } else {
    temps.scope.push({ id: cloneNode(id) });
  }
  return id;
}

/**
 * Return the `this` of a call of `member`, memoising the object of `member`
 * when it cannot be evaluated again:
 * `a.b.c` becomes `(_a$b = a.b).c`, and `_a$b` is returned.
 */
function memoiseReceiver(
  temps: Temporaries,
  member: t.MemberExpression | t.OptionalMemberExpression,
): t.Expression {
  const object = skipTransparentExprWrapperNodes(member.object);
  if (isSuper(object)) return thisExpression();
  if (
    temps.scope.isStatic(object) ||
    // The object is read again after the key, which can change it:
    // `o[(o = p, "m")]?.()` calls the method of the old `o` on the old `o`.
    (temps.pureGetters &&
      isSimpleMemberExpression(object) &&
      (!member.computed || temps.scope.isPure(member.property)))
  ) {
    return cloneNode(object);
  }
  const ref = memoise(temps, object);
  member.object = assignmentExpression("=", ref, object);
  return cloneNode(ref);
}

/**
 * `.bind` the lowered member to its object, when the chain is the callee of
 * a parenthesized call `(a?.b)()` or the tag of a tagged template, so that
 * the call has the proper `this`:
 * `(a?.b)()` is transformed to `(a == null ? void 0 : a.b.bind(a))()`.
 */
function bindReceiver(temps: Temporaries, member: t.Expression): t.Expression {
  const receiver = memoiseReceiver(temps, member as t.MemberExpression);
  return callExpression(memberExpression(member, identifier("bind")), [
    receiver,
  ]);
}

/**
 * Declare the deferred temporary variables of a lowered chain. A chain in a
 * parameter default cannot use variables of the enclosing scope, because
 * recursive calls would share them, so `contextPath` is moved into an arrow
 * function that declares them:
 * `function f(a, x = a.b?.c) {}` is transformed to
 * `function f(a, x = (_a$b => (_a$b = a.b) == null ? void 0 : _a$b.c)()) {}`.
 */
function declareTemporaries(
  { deferred }: Temporaries,
  contextPath: NodePath<t.Expression>,
) {
  if (!deferred?.length) return;
  const [iife] = contextPath.replaceWith(
    callExpression(arrowFunctionExpression([], contextPath.node), []),
  );
  const { scope } = iife.get("callee");
  for (const id of deferred) {
    scope.push({ id: cloneNode(id) });
  }
}

/**
 * Test if `link` is an optional call whose callee is a member that depends
 * on a `?.` below it without having one itself, as in `a?.b.c?.()`.
 */
function isCallOfKeptMember(link: OptionalChain): boolean {
  if (link.type !== "OptionalCallExpression") return false;
  const callee = skipTransparentExprWrapperNodes(link.callee);
  return callee.type === "OptionalMemberExpression" && !callee.optional;
}

interface ChainContext {
  /** The path that is replaced with the lowered chain */
  replacementPath: NodePath<t.Expression>;
  /**
   * The expression that moves into an arrow function together with the
   * chain when its temporary variables need one: see
   * `findOptionalChainContext`.
   */
  contextPath: NodePath<t.Expression>;
  ifNullish: t.Expression | undefined;
  /** Whether the lowered chain is `.bind`ed to its object */
  bind: boolean;
}

/**
 * Detect how the optional chain `path` is used, unless the caller already
 * specified where the lowered chain goes.
 */
function resolveContext(
  path: NodePath<OptionalChain>,
  { replacementPath, ifNullish, wrapLast }: TransformOptionalChainOptions,
): ChainContext {
  if (replacementPath) {
    return {
      replacementPath,
      contextPath: replacementPath,
      ifNullish,
      bind: false,
    };
  }

  const contextPath = findOptionalChainContext(path);

  if (contextPath.isUnaryExpression()) {
    // `delete a?.b` evaluates to `true` when `a` is nullish
    return {
      replacementPath: contextPath,
      contextPath,
      ifNullish: ifNullish ?? booleanLiteral(true),
      bind: false,
    };
  }

  if (contextPath.isAssignmentExpression()) {
    // `a?.b = c`, from the optional chaining assignment proposal
    if (!ifNullish && isParenthesized(path, contextPath.get("left"))) {
      // `(a?.b) = c` throws when `a` is nullish, after evaluating `c`
      ifNullish = callExpression(
        path.hub.addHelper("nullishReceiverError"),
        [],
      );
      if (contextPath.node.operator === "=") {
        ifNullish = sequenceExpression([
          cloneNode(contextPath.node.right),
          ifNullish,
        ]);
      }
    }
    return {
      replacementPath: contextPath,
      contextPath,
      ifNullish,
      bind: false,
    };
  }

  return {
    replacementPath: path,
    contextPath,
    ifNullish,
    // `(a?.b)()` and `` (a?.b)`` `` call `a.b` with `a` as `this`, while
    // `(a?.b())()` has no `this` to keep.
    bind:
      !wrapLast &&
      (contextPath.isCallExpression() ||
        contextPath.isTaggedTemplateExpression()) &&
      path.isOptionalMemberExpression(),
  };
}

interface NullishCheck {
  /** The expression that is compared to `null`. It may be an assignment. */
  check: t.Expression;
  /** The expression that is compared to `undefined`. It is cloned on use. */
  ref: t.Expression;
}

function buildNullishCheck(
  { check, ref }: NullishCheck,
  noDocumentAll: boolean,
  negate: boolean,
): t.Expression {
  if (noDocumentAll) {
    return binaryExpression(negate ? "!=" : "==", check, nullLiteral());
  }
  return logicalExpression(
    negate ? "&&" : "||",
    binaryExpression(negate ? "!==" : "===", check, nullLiteral()),
    binaryExpression(
      negate ? "!==" : "===",
      cloneNode(ref),
      buildUndefinedNode(),
    ),
  );
}

/**
 * Transform the optional chain that `path` belongs to into a series of
 * nullish checks, replacing `replacementPath` with
 * `check ? ifNullish : chain`.
 *
 * @returns `false` if the chain does not contain any `?.` and was left as is
 */
export function transformOptionalChain(
  path: NodePath<OptionalChain>,
  { noDocumentAll, pureGetters }: OptionalChainAssumptions,
  options: TransformOptionalChainOptions = {},
): boolean {
  const { onlyNearestOptional, wrapLast } = options;
  // With `onlyNearestOptional`, only the links from the nearest `?.` of
  // `path` up to the next `?.` above it are lowered. The links above stay an
  // optional chain in the result: `a?.#b.c?.d` becomes
  // `a == null ? void 0 : a.#b.c?.d`.
  const lowered = onlyNearestOptional ? findOptionalChainEnd(path, true) : null;
  path = findOptionalChainRoot(path);
  const { scope } = path;

  // The links of the chain to lower, from the outermost one to the innermost
  const chain: OptionalChain[] = [];
  // The links that are `optional`, i.e. that have a `?.`
  const optionals: OptionalChain[] = [];
  let link: t.Expression = (lowered ?? path).node;
  for (;;) {
    if (
      link.type !== "OptionalMemberExpression" &&
      link.type !== "OptionalCallExpression"
    ) {
      break;
    }
    chain.push(link);
    if (link.optional) {
      optionals.push(link);
      // The object of the nearest `?.` is kept as is, even if it is an
      // optional chain itself. The exception is `a?.b.c?.()`, which calls
      // `c` with `a?.b` as `this`: it can only be memoised if `.c` is a
      // regular member, since `(_a$b = a?.b).c` would not stop at a nullish
      // `a`. In that case, lower the next `?.` too.
      if (onlyNearestOptional && !isCallOfKeptMember(link)) break;
    }
    link = skipTransparentExprWrapperNodes(
      link.type === "OptionalMemberExpression" ? link.object : link.callee,
    );
  }

  if (optionals.length === 0) {
    // Malformed AST: there was an OptionalMemberExpression node
    // with no actual optional elements.
    return false;
  }

  const { replacementPath, contextPath, ifNullish, bind } = resolveContext(
    path,
    options,
  );
  const temps: Temporaries = {
    scope,
    pureGetters,
    deferred: scope.path.isPattern() ? [] : null,
  };

  for (const node of chain) {
    // @ts-expect-error Converting the optional chain in place
    node.type =
      node.type === "OptionalMemberExpression"
        ? "MemberExpression"
        : "CallExpression";
  }

  const nullish =
    ifNullish ??
    (willPathCastToBoolean(replacementPath)
      ? booleanLiteral(false)
      : buildUndefinedNode());
  const ifNullishBoolean = isBooleanLiteral(nullish);
  const ifNullishFalse = ifNullishBoolean && nullish.value === false;
  const ifNullishVoid =
    !ifNullishBoolean && isUnaryExpression(nullish, { operator: "void" });

  const checks: NullishCheck[] = [];

  let tmpVar: t.Identifier | undefined;

  for (let i = optionals.length - 1; i >= 0; i--) {
    const node = optionals[i] as unknown as
      t.MemberExpression | t.CallExpression;

    const isCall = isCallExpression(node);

    // super?.x and super?.() are invalid, so chainWithTypes is an Expression
    const chainWithTypes = (isCall ? node.callee : node.object) as t.Expression;
    const chain = skipTransparentExprWrapperNodes(chainWithTypes);

    if (isCall && isIdentifier(chain, { name: "eval" })) {
      // `eval?.()` is an indirect eval call transformed to `(0,eval)()`
      node.callee = sequenceExpression([numericLiteral(0), chain]);
      checks.push({ check: cloneNode(chain), ref: chain });
    } else if (
      // If we assume getters are pure (avoiding a Function#call) and we are at the call,
      // we can avoid a needless memoize. We only do this if the callee is a simple member
      // expression, to avoid multiple calls to nested call expressions.
      (pureGetters && isCall && isSimpleMemberExpression(chain)) ||
      isStaticForNullishCheck(scope, chain, pureGetters)
    ) {
      checks.push({ check: cloneNode(chainWithTypes), ref: chainWithTypes });
    } else {
      // We cannot reuse the tmpVar for calls, because we need to
      // store both the method and the receiver.
      if (!tmpVar || isCall) {
        tmpVar = memoise(temps, chain);
      }
      const memoised = cloneNode(tmpVar);
      if (isCall) {
        node.callee = memoised;
      } else {
        node.object = memoised;
      }

      // Ensure call expressions have the proper `this`
      // `foo.bar()` has context `foo`. With `onlyNearestOptional`, the callee
      // can be a kept optional chain: `a?.b?.()` has context `a`.
      if (
        isCall &&
        (isMemberExpression(chain) || isOptionalMemberExpression(chain))
      ) {
        // We need to memoize the context object, and change the call into a Function#call.
        // `a.?b.?()` translates roughly to `(_b = _a.b) != null && _b.call(_a)`
        node.arguments.unshift(memoiseReceiver(temps, chain));
        node.callee = memberExpression(memoised, identifier("call"));
      }

      // `chainWithTypes` is not cloned: it has been detached from the chain
      // and it may contain the memoised context of a call expression.
      checks.push({
        check: assignmentExpression("=", cloneNode(tmpVar), chainWithTypes),
        ref: tmpVar,
      });
    }
  }

  let result = replacementPath.node;
  if (wrapLast) {
    result = wrapLast(result);
  } else if (bind) {
    result = bindReceiver(temps, result);
  }

  const logicalOp = ifNullishFalse ? "&&" : "||";

  let test = buildNullishCheck(checks[0], noDocumentAll, ifNullishFalse);
  for (let i = 1; i < checks.length; i++) {
    test = logicalExpression(
      logicalOp,
      test,
      buildNullishCheck(checks[i], noDocumentAll, ifNullishFalse),
    );
  }

  replacementPath.replaceWith(
    ifNullishBoolean || (ifNullishVoid && isValueIgnored(replacementPath))
      ? logicalExpression(logicalOp, test, result)
      : conditionalExpression(test, nullish, result),
  );
  declareTemporaries(temps, contextPath);

  return true;
}
