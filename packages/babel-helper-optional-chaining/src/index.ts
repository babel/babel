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
  skipTransparentExprWrappers,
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
   * tag of a template literal `(a?.b)\`\``.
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
 * Test if a given optional chain `path` needs to be memoized
 */
function needsMemoize(path: NodePath<OptionalChain>, pureGetters: boolean) {
  let optionalPath: NodePath<t.Expression> = path;
  const { scope } = path;
  while (
    optionalPath.isOptionalMemberExpression() ||
    optionalPath.isOptionalCallExpression()
  ) {
    const { node } = optionalPath;
    const childPath = skipTransparentExprWrappers(
      optionalPath.isOptionalMemberExpression()
        ? optionalPath.get("object")
        : optionalPath.get("callee"),
    );
    if (node.optional) {
      return !isStaticForNullishCheck(scope, childPath.node, pureGetters);
    }

    optionalPath = childPath;
  }
  return false;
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
 * Build the `wrapLast` function used when the chain is the callee of a
 * parenthesized call `(a?.b)()` or the tag of a tagged template, so that
 * the call has the proper `this`:
 * `(a?.b)()` is transformed to `(a == null ? undefined : a.b.bind(a))()`.
 */
function buildBindWrapper(scope: Scope, pureGetters: boolean) {
  return (replacement: t.Expression) => {
    const member = replacement as t.MemberExpression;
    // object must not be Super as super?.foo is invalid
    const object = skipTransparentExprWrapperNodes(
      member.object,
    ) as t.Expression;
    let baseRef: t.Identifier | null = null;
    if (!pureGetters || !isSimpleMemberExpression(object)) {
      // memoize the context object when getters are not always pure
      // or the object is not a simple member expression
      // `(a?.b.c)()` to `(a == null ? undefined : (_a$b = a.b).c.bind(_a$b))()`
      if (!scope.isStatic(object)) {
        baseRef = generateUidIdentifierBasedOnSource(scope, object);
        scope.push({ id: cloneNode(baseRef) });
        member.object = assignmentExpression("=", baseRef, object);
      }
    }
    return callExpression(memberExpression(member, identifier("bind")), [
      cloneNode(baseRef ?? object),
    ]);
  };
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
  const { onlyNearestOptional } = options;
  // With `onlyNearestOptional`, only the links from the nearest `?.` of
  // `path` up to the next `?.` above it are lowered. The links above stay an
  // optional chain in the result: `a?.#b.c?.d` becomes
  // `a == null ? void 0 : a.#b.c?.d`.
  const lowered = onlyNearestOptional ? findOptionalChainEnd(path, true) : null;
  path = findOptionalChainRoot(path);
  const { scope } = path;
  let { replacementPath, ifNullish, wrapLast } = options;
  let isDelete = false;

  if (!replacementPath) {
    // maybeWrapped points to the outermost transparent expression wrapper
    // or the path itself
    const maybeWrapped = findOutermostTransparentParent(path);
    const { parentPath } = maybeWrapped;

    if (parentPath.isUnaryExpression({ operator: "delete" })) {
      replacementPath = parentPath;
      isDelete = true;
    } else if (parentPath.isAssignmentExpression({ left: maybeWrapped.node })) {
      // `a?.b = c`, from the optional chaining assignment proposal
      replacementPath = parentPath;
      if (!ifNullish && isParenthesized(path, maybeWrapped)) {
        // `(a?.b) = c` throws when `a` is nullish, after evaluating `c`
        ifNullish = callExpression(
          path.hub.addHelper("nullishReceiverError"),
          [],
        );
        if (parentPath.node.operator === "=") {
          ifNullish = sequenceExpression([
            cloneNode(parentPath.node.right),
            ifNullish,
          ]);
        }
      }
    } else {
      replacementPath = path;
      if (
        (parentPath.isCallExpression({ callee: maybeWrapped.node }) ||
          parentPath.isTaggedTemplateExpression({ tag: maybeWrapped.node })) &&
        // The chain is a member expression: if it were a call, its parent would
        // be an OptionalCallExpression and not a plain CallExpression.
        path.isOptionalMemberExpression()
      ) {
        // `(a?.b)()` and `` (a?.b)`` `` call `a.b` with `a` as `this`
        wrapLast ??= buildBindWrapper(scope, pureGetters);
      }
    }
  }

  // Replace `function (a, x = a.b?.c) {}` to `function (a, x = (() => a.b?.c)() ){}`
  // so the temporary variable can be injected in correct scope
  if (scope.path.isPattern() && needsMemoize(lowered ?? path, pureGetters)) {
    replacementPath.replaceWith(
      callExpression(arrowFunctionExpression([], replacementPath.node), []),
    );
    // The injected optional chain will be queued and eventually transformed when visited
    return true;
  }

  const chain: OptionalChain[] = [];
  const optionals: OptionalChain[] = [];

  let optionalPath: NodePath<t.Expression> = lowered ?? path;
  for (;;) {
    if (optionalPath.isOptionalMemberExpression()) {
      chain.push(optionalPath.node);
      if (optionalPath.node.optional) optionals.push(optionalPath.node);
      optionalPath = skipTransparentExprWrappers(optionalPath.get("object"));
    } else if (optionalPath.isOptionalCallExpression()) {
      chain.push(optionalPath.node);
      if (optionalPath.node.optional) optionals.push(optionalPath.node);
      optionalPath = skipTransparentExprWrappers(optionalPath.get("callee"));
    } else {
      break;
    }
    // The object of the nearest `?.` is kept as is, even if it is an
    // optional chain itself. The exception is `a?.b.c?.()`, which calls
    // `c` with `a?.b` as `this`: it can only be memoised if `.c` is a
    // regular member, since `(_a$b = a?.b).c` would not stop at a nullish
    // `a`. In that case, lower the next `?.` too.
    if (
      onlyNearestOptional &&
      optionals.length > 0 &&
      !isCallOfKeptMember(optionals[optionals.length - 1])
    ) {
      break;
    }
  }

  if (optionals.length === 0) {
    // Malformed AST: there was an OptionalMemberExpression node
    // with no actual optional elements.
    return false;
  }

  for (const node of chain) {
    // @ts-expect-error Converting the optional chain in place
    node.type =
      node.type === "OptionalMemberExpression"
        ? "MemberExpression"
        : "CallExpression";
  }

  // `delete a?.b` evaluates to `true` when `a` is nullish
  const nullish =
    ifNullish ??
    (isDelete
      ? booleanLiteral(true)
      : willPathCastToBoolean(replacementPath)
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

    let ref: t.Expression;
    let check: t.Expression;
    if (isCall && isIdentifier(chain, { name: "eval" })) {
      check = cloneNode(chain);
      ref = chain;
      // `eval?.()` is an indirect eval call transformed to `(0,eval)()`
      node.callee = sequenceExpression([numericLiteral(0), chain]);
    } else if (pureGetters && isCall && isSimpleMemberExpression(chain)) {
      // If we assume getters are pure (avoiding a Function#call) and we are at the call,
      // we can avoid a needless memoize. We only do this if the callee is a simple member
      // expression, to avoid multiple calls to nested call expressions.
      check = cloneNode(chainWithTypes);
      ref = chainWithTypes;
    } else if (isStaticForNullishCheck(scope, chain, pureGetters)) {
      check = cloneNode(chainWithTypes);
      ref = chainWithTypes;
    } else {
      // We cannot reuse the tmpVar for calls, because we need to
      // store both the method and the receiver.
      if (!tmpVar || isCall) {
        tmpVar = generateUidIdentifierBasedOnSource(scope, chain);
        scope.push({ id: cloneNode(tmpVar) });
      }
      ref = tmpVar;
      // Here `chainWithTypes` MUST NOT be cloned because it could be
      // updated when generating the memoised context of a call
      // expression.
      check = assignmentExpression("=", cloneNode(tmpVar), chainWithTypes);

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
        const { object } = chain;
        let context: t.Expression;
        if (isSuper(object)) {
          context = thisExpression();
        } else {
          let memoized: t.Identifier | null = null;
          if (!scope.isStatic(object)) {
            memoized = generateUidIdentifierBasedOnSource(scope, object);
            scope.push({ id: cloneNode(memoized) });
          }
          if (memoized) {
            context = memoized;
            chain.object = assignmentExpression("=", memoized, object);
          } else {
            context = object;
          }
        }

        node.arguments.unshift(cloneNode(context));
        node.callee = memberExpression(memoised, identifier("call"));
      }
    }

    checks.push({ check, ref });
  }

  let result = replacementPath.node;
  if (wrapLast) result = wrapLast(result);

  const isEvaluationValueIgnored =
    (isExpressionStatement(replacementPath.parent) &&
      !replacementPath.isCompletionRecord()) ||
    (isSequenceExpression(replacementPath.parent) &&
      replacementPath.parent.expressions[
        replacementPath.parent.expressions.length - 1
      ] !== replacementPath.node);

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
    ifNullishBoolean || (ifNullishVoid && isEvaluationValueIgnored)
      ? logicalExpression(logicalOp, test, result)
      : conditionalExpression(test, nullish, result),
  );

  return true;
}
