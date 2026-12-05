import { types as t } from "@babel/core";
import type { File, NodePath, Scope } from "@babel/core";
import { preventNamedEvaluation } from "@babel/helper-named-evaluation";
import { skipTransparentExprWrapperNodes } from "@babel/helper-skip-transparent-expression-wrappers";
import { isDefaultEvaluationObservable } from "@babel/plugin-transform-parameters";
import { FEATURES } from "./features.ts";
import { adoptMovedPaths } from "./scope.ts";

export type PatternTarget =
  | t.LVal
  | t.PatternLike
  | t.TSParameterProperty
  | t.OptionalMemberExpression
  | null
  | undefined;

/**
 * Whether `target` contains anything that must be lowered given the enabled
 * features. When the `destructuring` feature is enabled every pattern must be
 * lowered; otherwise only object rest elements and private keys are.
 */
export function needsLowering(
  target: PatternTarget,
  features: number,
): boolean {
  if (!target) return false;
  switch (target.type) {
    case "ObjectPattern":
      if (features & FEATURES.destructuring) return true;
      return target.properties.some(prop =>
        propertyNeedsLoweringDeep(prop, features),
      );
    case "ArrayPattern":
      if (features & FEATURES.destructuring) return true;
      return target.elements.some(element => needsLowering(element, features));
    case "AssignmentPattern":
      return needsLowering(target.left, features);
    case "RestElement":
      return needsLowering(target.argument, features);
    default:
      return false;
  }
}

/**
 * Whether a property of an object pattern is lowered itself, as a rest
 * element or a private key.
 */
function propertyNeedsLowering(
  prop: t.ObjectProperty | t.RestElement,
  features: number,
): boolean {
  return prop.type === "RestElement"
    ? !!(features & FEATURES.objectRest)
    : prop.key.type === "PrivateName" &&
        !!(features & FEATURES.privateDestructuring);
}

/** Whether a property of an object pattern must be lowered. */
export function propertyNeedsLoweringDeep(
  prop: t.ObjectProperty | t.RestElement,
  features: number,
): boolean {
  return (
    propertyNeedsLowering(prop, features) ||
    (prop.type === "ObjectProperty" &&
      needsLowering(prop.value as PatternTarget, features))
  );
}

/**
 * In partial lowering, the property of an object pattern whose value needs to
 * be lowered, when the pattern itself can stay untranspiled with that value
 * replaced by a temporary: only its last property can be. A following
 * property (even a plain identifier, whose read can call a getter) would be
 * evaluated before the value is destructured, and its abrupt completion.
 */
export function getLoweredValue(
  pattern: t.ObjectPattern,
  features: number,
): t.ObjectProperty | null {
  const { properties } = pattern;
  const last = properties[properties.length - 1];
  if (
    last?.type !== "ObjectProperty" ||
    propertyNeedsLowering(last, features) ||
    !needsLowering(last.value as PatternTarget, features)
  ) {
    return null;
  }
  // A rest element can only be the last property
  for (let i = 0; i < properties.length - 1; i++) {
    if (propertyNeedsLoweringDeep(properties[i], features)) return null;
  }
  return last;
}

/** The member expression assigned by `target`, e.g. `a.b` in `a.b as T`. */
export function getMemberTarget(target: t.Node): t.MemberExpression | null {
  const node = skipTransparentExprWrapperNodes(target);
  return t.isMemberExpression(node) ? node : null;
}

/**
 * Whether one of the assignment targets of the pattern is a member
 * expression, accepted by `test` if given.
 */
export function hasMemberTarget(
  target: PatternTarget,
  test?: (member: t.MemberExpression) => boolean,
): boolean {
  if (!target) return false;
  switch (target.type) {
    case "ObjectPattern":
      return target.properties.some(prop =>
        hasMemberTarget(
          prop.type === "RestElement" ? prop : (prop.value as PatternTarget),
          test,
        ),
      );
    case "ArrayPattern":
      return target.elements.some(element => hasMemberTarget(element, test));
    case "AssignmentPattern":
      return hasMemberTarget(target.left, test);
    case "RestElement":
      return hasMemberTarget(target.argument, test);
    default: {
      const member = getMemberTarget(target);
      return member !== null && (!test || test(member));
    }
  }
}

export function hasPrivateClassElement(node: t.ClassBody): boolean {
  return node.body.some(
    element => "key" in element && t.isPrivateName(element.key),
  );
}

/** Whether the last property or element of the pattern is a rest element. */
export function hasRestElement(
  pattern: t.ObjectPattern | t.ArrayPattern,
): boolean {
  const list =
    pattern.type === "ObjectPattern" ? pattern.properties : pattern.elements;
  return list[list.length - 1]?.type === "RestElement";
}

export function isPureVoid(node: t.Node, scope: Scope): boolean {
  return (
    (t.isUnaryExpression(node, { operator: "void" }) &&
      t.isPureish(node.argument)) ||
    (t.isIdentifier(node, { name: "undefined" }) &&
      !scope.hasBinding("undefined", { noGlobals: true }))
  );
}

/**
 * Whether the value is known to pass RequireObjectCoercible, i.e. it can
 * neither be null nor undefined.
 */
export function isObjectCoercible(node: t.Node): boolean {
  switch (node.type) {
    case "ObjectExpression":
    case "ArrayExpression":
    case "FunctionExpression":
    case "ArrowFunctionExpression":
    case "ClassExpression":
    case "NewExpression":
    case "TemplateLiteral":
    case "StringLiteral":
    case "NumericLiteral":
    case "BigIntLiteral":
    case "BooleanLiteral":
    case "RegExpLiteral":
      return true;
    default:
      // `this` is undefined in strict functions and at the top level of
      // modules.
      return false;
  }
}

/**
 * Whether evaluating `node` can neither throw nor run user code: it is an
 * identifier referencing a binding that is initialized when `node` is
 * evaluated in `scope`. Lexical bindings must be declared before `node` in
 * the same function, so that they are not in their TDZ (outside of `switch`
 * statements, whose cases can skip declarations).
 */
export function isInitializedReference(node: t.Node, scope: Scope): boolean {
  if (!t.isIdentifier(node)) return false;
  const binding = scope.getBinding(node.name);
  if (!binding) return false;
  switch (binding.kind) {
    case "var":
    case "hoisted":
      return true;
    case "param": {
      // In their TDZ in the parameter list
      const fn = binding.scope.block as t.Function;
      return node.start != null && node.start >= fn.body.start!;
    }
    case "let":
    case "const": {
      const { end } = binding.path.node;
      return (
        end != null &&
        node.start != null &&
        end <= node.start &&
        binding.scope.getFunctionParent() === scope.getFunctionParent() &&
        !binding.scope.path.isSwitchStatement()
      );
    }
    default:
      return false;
  }
}

const referencesArgumentsCache = new WeakMap<t.Function, boolean>();

function findArgumentsReference(node: t.Node) {
  // Other functions have their own arguments object, but the computed key of
  // a method uses the enclosing one
  if (t.isFunction(node) && !t.isArrowFunctionExpression(node)) {
    return t.isMethod(node) &&
      node.computed &&
      t.traverseFast(node.key, findArgumentsReference)
      ? t.traverseFast.stop
      : t.traverseFast.skip;
  }
  if (
    t.isIdentifier(node, { name: "arguments" }) ||
    t.isIdentifier(node, { name: "eval" })
  ) {
    return t.traverseFast.stop;
  }
}

/**
 * Whether `node` references a parameter of a sloppy function with a simple
 * parameter list, whose mapped arguments object can change it without a
 * constant violation of its binding: `arguments[0] = 1`.
 */
export function isMappedParameter(node: t.Identifier, scope: Scope): boolean {
  const binding = scope.getBinding(node.name);
  // A parameter inserted by Babel replaces a non-simple parameter (whose
  // arguments object is kept unmapped), or belongs to a generated function.
  if (binding?.kind !== "param" || binding.identifier.start == null) {
    return false;
  }
  const fn = binding.scope.path;
  if (
    !fn.isFunction() ||
    fn.isArrowFunctionExpression() ||
    !fn.node.params.every(param => t.isIdentifier(param)) ||
    fn.isInStrictMode()
  ) {
    return false;
  }
  let references = referencesArgumentsCache.get(fn.node);
  if (references === undefined) {
    references = !!t.traverseFast(fn.node.body, findArgumentsReference);
    referencesArgumentsCache.set(fn.node, references);
  }
  return references;
}

/**
 * Whether a computed key can be evaluated and coerced again later, with no
 * observable effects: `Symbol.for` always returns the same symbol for a
 * key (registered symbols), and well-known symbols are not writable.
 */
export function isStablePropertyKey(node: t.Node, scope: Scope): boolean {
  if (isPrimitiveExpression(node))
    return isNullOrEvaluationUnobservable(node, scope);
  if (isWellKnownSymbol(node, scope)) return true;
  return (
    isSymbolFor(node, scope) &&
    node.arguments.length === 1 &&
    isStablePropertyKey(node.arguments[0], scope)
  );
}

const SIDE_EFFECT_NODES = new Set([
  "CallExpression",
  "OptionalCallExpression",
  "NewExpression",
  "AssignmentExpression",
  "UpdateExpression",
  "YieldExpression",
  "AwaitExpression",
  "TaggedTemplateExpression",
]);

function isSideEffect(node: t.Node): boolean {
  if (t.isUnaryExpression(node)) {
    return (
      node.operator === "delete" ||
      (["+", "-", "~"].includes(node.operator) &&
        !isPrimitiveExpression(node.argument))
    );
  }
  if (t.isBinaryExpression(node)) {
    return (
      node.operator !== "===" &&
      node.operator !== "!==" &&
      (!isPrimitiveExpression(node.left) || !isPrimitiveExpression(node.right))
    );
  }
  if (t.isTemplateLiteral(node)) return node.expressions.length > 0;
  return SIDE_EFFECT_NODES.has(node.type);
}

/**
 * Whether evaluating `node` can run user code: side effects, but also
 * property reads, which can trigger getters.
 */
export function mayRunUserCode(node: t.Node): boolean {
  return t.traverseFast(node, child => {
    if (
      isSideEffect(child) ||
      t.isMemberExpression(child) ||
      t.isOptionalMemberExpression(child)
    ) {
      return t.traverseFast.stop;
    }
  });
}

/**
 * Whether evaluating the reference of an assignment target (but not
 * writing to it) can run user code.
 */
export function targetReferenceMayRunUserCode(
  target: t.MemberExpression,
): boolean {
  return (
    mayRunUserCode(target.object) ||
    (target.computed && mayRunUserCode(target.property))
  );
}

/**
 * Whether evaluating a value (or an array hole) can be delayed or omitted
 * without observable effects or errors.
 */
export function isNullOrEvaluationUnobservable(
  node: t.Node | null,
  scope: Scope,
): boolean {
  return node === null || !isDefaultEvaluationObservable(node, scope);
}

/**
 * The completion of a statement list, as far as it is statically known:
 * "empty" when every statement completes empty, "value" when a statement
 * produces a value (`if`, loops or `try` complete with `undefined` at least)
 * before the list is exited by a `break` or `continue` ("abrupt"), which
 * complete empty as well.
 */
type ListCompletion = "empty" | "abrupt" | "value";

function getListCompletion(statements: t.Node[], start = 0): ListCompletion {
  for (let i = start; i < statements.length; i++) {
    const completion = getStatementCompletion(statements[i]);
    if (completion !== "empty") return completion;
  }
  return "empty";
}

function getStatementCompletion(node: t.Node): ListCompletion {
  switch (node.type) {
    case "EmptyStatement":
    case "DebuggerStatement":
    case "VariableDeclaration":
    case "FunctionDeclaration":
    case "ClassDeclaration":
      return "empty";
    case "BreakStatement":
    case "ContinueStatement":
      return "abrupt";
    case "BlockStatement":
      return getListCompletion(node.body);
    case "SwitchCase":
      return getListCompletion(node.consequent);
    case "LabeledStatement":
      return getStatementCompletion(node.body);
    default:
      return "value";
  }
}

/**
 * Whether a statement keeps the completion value of the previous statements:
 * it completes empty, or exits with a `break` or `continue` carrying it.
 */
export function keepsCompletionValue(statement: t.Statement): boolean {
  return getStatementCompletion(statement) !== "value";
}

/**
 * Whether the completion value of a statement can be observed: it is the
 * completion value of a script (e.g. with `eval`) or of a `do` expression,
 * kept by the following statements.
 */
export function isCompletionObservable(path: NodePath): boolean {
  // After a `break` or `continue`, the following statements of the outer
  // lists may be skipped: conservatively assume the value is kept.
  let abrupt = false;
  for (let current = path; ; current = current.parentPath) {
    const { container, key, parentPath } = current;
    if (!abrupt && Array.isArray(container)) {
      const completion = getListCompletion(container, (key as number) + 1);
      if (completion === "value") return false;
      abrupt = completion === "abrupt";
    }
    if (parentPath.isProgram()) {
      return parentPath.node.sourceType !== "module";
    }
    if (parentPath.isDoExpression()) return true;
    if (parentPath.isFunction() || parentPath.isStaticBlock()) return false;
  }
}

/**
 * Whether the value of the expression at `path` is observable. Used to
 * decide if a destructuring assignment must preserve its completion value.
 */
export function isValueUsed(path: NodePath<t.Expression>): boolean {
  let current: NodePath = path;
  for (;;) {
    const parentPath: NodePath = current.parentPath;
    if (parentPath.isSequenceExpression()) {
      if (current.key !== parentPath.node.expressions.length - 1) return false;
      current = parentPath;
      continue;
    }
    if (parentPath.isExpressionStatement()) {
      return isCompletionObservable(parentPath);
    }
    if (
      parentPath.isForStatement() &&
      (current.key === "init" || current.key === "update")
    ) {
      return false;
    }
    return true;
  }
}

const temporaries = new WeakMap<Scope, Set<string>>();

/**
 * Record a temporary variable created by the lowering, which user code never
 * assigns: it can be read again instead of being copied to another
 * temporary. Identifiers generated by `scope.rename` for user bindings are
 * not recorded, as user code may reassign them.
 */
export function markTemporary(scope: Scope, name: string) {
  const program = scope.getProgramParent();
  let names = temporaries.get(program);
  if (!names) temporaries.set(program, (names = new Set()));
  names.add(name);
}

export function isTemporary(scope: Scope, name: string): boolean {
  return !!temporaries.get(scope.getProgramParent())?.has(name);
}

/**
 * Whether one of `nodes` contains an identifier with one of `names`, or JSX,
 * which references its tag and the names of the JSX transform (`React`).
 */
function referencesName(nodes: t.Node[], names: ReadonlySet<string>): boolean {
  return (
    names.size > 0 &&
    nodes.some(node =>
      t.traverseFast(node, child =>
        (t.isIdentifier(child) && names.has(child.name)) ||
        t.isJSXElement(child) ||
        t.isJSXFragment(child)
          ? t.traverseFast.stop
          : undefined,
      ),
    )
  );
}

/**
 * Nest the body of `path` in a new block, keeping the paths of its nodes (and
 * so their scope information).
 */
function wrapBodyInBlock(path: NodePath<t.Loop | t.CatchClause>) {
  const bodyPath = path.get("body") as NodePath<t.Statement>;
  const body = bodyPath.node;
  // Empty when its path is created, which crawls the new block scope
  path.node.body = t.blockStatement([]);
  const block = path.get("body") as NodePath<t.BlockStatement>;
  block.node.body.push(body);
  adoptMovedPaths(block, new Map([[body, bodyPath]]));
  // Its scope was set up before its parent node was updated
  bodyPath.setContext(bodyPath.context);
  if (path.isCatchClause()) {
    // The body of a catch clause shares its scope, unlike the nested block:
    // the new scope of the block, crawled when set up, has the declarations
    // of the body.
    const { bindings } = bodyPath.scope;
    for (const name of Object.keys(bindings)) {
      if (
        path.scope.getOwnBinding(name)?.identifier === bindings[name].identifier
      ) {
        path.scope.removeOwnBinding(name);
      }
    }
  }
}

/**
 * Insert the statements destructuring a pattern at the start of the block
 * body of `path`. When the body declares a name they reference (one of
 * `bodyNames`), its declarations must not shadow it for them: the body is
 * nested in a new block instead, after them. Returns the inserted paths,
 * whose scope information is not registered.
 */
function unshiftBody(
  path: NodePath<t.ForXStatement | t.CatchClause>,
  statements: t.Statement[],
  bodyNames: string[],
): NodePath<t.Statement>[] {
  if (referencesName(statements, new Set(bodyNames))) wrapBodyInBlock(path);
  const body = path.get("body") as NodePath<t.BlockStatement>;
  body.node.body.unshift(...statements);
  return body.get("body").slice(0, statements.length);
}

/**
 *   for (const { a = b } of z) { let b; }
 *   ->  for (const _ref of z) { const { a = b } = _ref; { let b; } }
 */
export function unshiftForXStatementBody(
  statementPath: NodePath<t.ForXStatement>,
  newStatements: t.Statement[],
): NodePath<t.Statement>[] {
  statementPath.ensureBlock();
  return unshiftBody(
    statementPath,
    newStatements,
    Object.keys(statementPath.get("body").scope.bindings),
  );
}

/**
 * The body of a catch clause shares its scope: its own declarations are the
 * bindings that are not the parameter's (called before the parameter is
 * replaced).
 *   catch ({ a = b }) { let b; }  ->  catch (_ref) { let { a = b } = _ref; { let b; } }
 */
export function unshiftCatchClauseBody(
  path: NodePath<t.CatchClause>,
  statements: t.Statement[],
): NodePath<t.Statement>[] {
  const paramNames = t.getBindingIdentifiers(path.node.param!);
  return unshiftBody(
    path,
    statements,
    Object.keys(path.scope.bindings).filter(name => !paramNames[name]),
  );
}

export interface ExcludedKey {
  key: t.Expression | t.PrivateName;
  computed: boolean;
  /**
   * The key is known to evaluate to a primitive property key, so it does
   * not need to be converted with `toPropertyKey`.
   */
  primitive?: boolean;
}

/** Whether evaluating an expression produces a primitive value. */
function isPrimitiveExpression(key: t.Node): boolean {
  return (
    getLiteralKeyString(key) !== null ||
    t.isTemplateLiteral(key) ||
    t.isUnaryExpression(key) ||
    t.isBinaryExpression(key) ||
    t.isUpdateExpression(key)
  );
}

const wellKnownSymbols = new Set([
  "asyncDispose",
  "asyncIterator",
  "dispose",
  "hasInstance",
  "isConcatSpreadable",
  "iterator",
  "match",
  "matchAll",
  "replace",
  "search",
  "species",
  "split",
  "toPrimitive",
  "toStringTag",
  "unscopables",
]);

/**
 * Whether an expression already produces a string or symbol property key.
 * A well-known symbol may be `undefined` in older runtimes.
 */
export function isPropertyKeyExpression(key: t.Node, scope: Scope): boolean {
  return (
    t.isStringLiteral(key) ||
    t.isTemplateLiteral(key) ||
    t.isUnaryExpression(key, { operator: "typeof" }) ||
    isSymbolFor(key, scope)
  );
}

/** `Symbol.iterator`, and the other well-known symbols */
function isWellKnownSymbol(key: t.Node, scope: Scope): boolean {
  return (
    t.isMemberExpression(key, { computed: false }) &&
    t.isIdentifier(key.object, { name: "Symbol" }) &&
    t.isIdentifier(key.property) &&
    wellKnownSymbols.has(key.property.name) &&
    !scope.hasBinding("Symbol", { noGlobals: true })
  );
}

/** `Symbol.for(...)` */
function isSymbolFor(key: t.Node, scope: Scope): key is t.CallExpression {
  return (
    t.isCallExpression(key) &&
    t.matchesPattern(key.callee, "Symbol.for") &&
    !scope.hasBinding("Symbol", { noGlobals: true })
  );
}

export function getLiteralKeyString(key: t.Node): string | null {
  switch (key.type) {
    case "StringLiteral":
      return key.value;
    case "NumericLiteral":
    case "BigIntLiteral":
    case "BooleanLiteral":
      return String(key.value);
    case "NullLiteral":
      return "null";
    default:
      return null;
  }
}

/** `Object.assign`, or the `extends` helper. */
export function getExtendsHelper(
  useBuiltIns: boolean,
  addHelper: File["addHelper"],
): t.Expression {
  return useBuiltIns
    ? t.memberExpression(t.identifier("Object"), t.identifier("assign"))
    : addHelper("extends");
}

/**
 * Build `objectWithoutProperties(objRef, [...excludedKeys])`. Without excluded
 * keys, snapshot the source with Object.assign first, preserving its own-key,
 * descriptor and value trap order.
 */
export function buildObjectExcludingKeys(
  excludedKeys: ExcludedKey[],
  objRef: t.Expression | (() => t.Expression),
  scope: Scope,
  addHelper: File["addHelper"],
  objectRestNoSymbols: boolean,
  useBuiltIns: boolean = false,
): t.CallExpression {
  // `objRef` may be needed more than once: either clone it, or ask the
  // caller for a new node each time.
  let getObjRef: () => t.Expression;
  if (typeof objRef === "function") {
    getObjRef = objRef;
  } else {
    let first = true;
    getObjRef = () => {
      if (first) {
        first = false;
        return objRef;
      }
      return t.cloneNode(objRef);
    };
  }

  const helperName = objectRestNoSymbols
    ? "objectWithoutPropertiesLoose"
    : "objectWithoutProperties";

  const keys: t.Expression[] = [];
  const seen = new Set<string>();
  // Whether the keys can be hoisted to the program, as an array of literals
  let allLiteral = true;
  let allPrimitive = true;
  for (const prop of excludedKeys) {
    const { key } = prop;
    if (t.isPrivateName(key)) {
      // private keys are not enumerable
      continue;
    }
    const name =
      t.isIdentifier(key) && !prop.computed
        ? key.name
        : getLiteralKeyString(key);
    if (name !== null) {
      if (seen.has(name)) continue;
      seen.add(name);
      keys.push(t.stringLiteral(name));
    } else {
      keys.push(t.cloneNode(key));
      allLiteral = false;
      if (!prop.primitive && !t.isTemplateLiteral(key)) allPrimitive = false;
    }
  }

  if (keys.length === 0) {
    return t.callExpression(addHelper(helperName), [
      // The null prototype lets Object.assign create an own __proto__ data
      // property. The rest helper then copies these plain data properties
      // to an ordinary object without touching the original source again.
      t.callExpression(getExtendsHelper(useBuiltIns, addHelper), [
        t.callExpression(
          t.memberExpression(t.identifier("Object"), t.identifier("create")),
          [t.nullLiteral()],
        ),
        t.sequenceExpression([
          t.callExpression(addHelper("objectDestructuringEmpty"), [
            getObjRef(),
          ]),
          getObjRef(),
        ]),
      ]),
      t.arrayExpression([]),
    ]);
  }

  let keyExpression: t.Expression = t.arrayExpression(keys);

  if (!allPrimitive) {
    keyExpression = t.callExpression(
      t.memberExpression(keyExpression, t.identifier("map")),
      [addHelper("toPropertyKey")],
    );
  } else if (allLiteral && !t.isProgram(scope.block)) {
    // Hoist definition of excluded keys, so that it's not created each time.
    const programScope = scope.getProgramParent();
    const id = programScope.generateUidIdentifier("excluded");

    programScope.push({
      id,
      init: keyExpression,
      kind: "const",
    });

    keyExpression = t.cloneNode(id);
  }

  return t.callExpression(addHelper(helperName), [getObjRef(), keyExpression]);
}

/**
 * In partial lowering, replace the elements of an array pattern from the
 * first one that needs to be lowered with temporaries, `hoist`ed to be
 * destructured after the pattern; the first one keeps its untranspiled parts
 * (hoistFirstTarget). The following elements are hoisted too, as they must
 * not be bound before the hoisted parts run, which can run user code or throw;
 * their array patterns only binding identifiers stay, iterated before the
 * iterator is closed, with all their elements hoisted (`split` is set).
 * Other array patterns are hoisted whole: an element default or pattern
 * which throws must stop their iteration.
 */
export function splitArrayPattern(
  pattern: t.ArrayPattern,
  features: number,
  scope: Scope,
  hoist: Hoist,
  // Whether all the elements are hoisted
  split = false,
) {
  const { elements } = pattern;
  for (let i = 0; i < elements.length; i++) {
    const element = elements[i];
    // Elisions and `void` don't bind anything: keep them in the pattern,
    // `void = _ref` would be invalid.
    if (!element || element.type === "VoidPattern") continue;
    if (!split && !needsLowering(element, features)) continue;
    const first = !split;
    split = true;
    if (element.type === "RestElement") {
      element.argument = replaceWithTemporary(element.argument, scope, hoist);
    } else if (first) {
      elements[i] = hoistFirstTarget(element, features, scope, hoist);
    } else if (
      element.type === "ArrayPattern" &&
      bindsOnlyIdentifiers(element)
    ) {
      splitArrayPattern(element, features, scope, hoist, true);
    } else {
      elements[i] = replaceWithTemporary(element, scope, hoist);
    }
  }
}

function bindsOnlyIdentifiers(node: t.Node | null): boolean {
  if (!node) return true;
  switch (node.type) {
    case "Identifier":
    case "VoidPattern":
      return true;
    case "RestElement":
      return bindsOnlyIdentifiers(node.argument);
    case "ArrayPattern":
      return node.elements.every(bindsOnlyIdentifiers);
    default:
      return false;
  }
}

type Hoist = (target: t.LVal | t.PatternLike, id: t.Identifier) => void;

/** Replace `target` with a temporary, `hoist`ed to be destructured later. */
function replaceWithTemporary(
  target: t.LVal | t.PatternLike,
  scope: Scope,
  hoist: Hoist,
): t.Identifier {
  const id = scope.generateUidIdentifier("ref");
  hoist(target, id);
  return t.cloneNode(id);
}

/**
 * Replace the lowered part of the first hoisted target of an array pattern
 * with a temporary to be `hoist`ed, keeping untranspiled the parts evaluated
 * before it, while iterating: its default value, its array pattern (split in
 * turn), and its object pattern when only its last value is lowered
 * (getLoweredValue). `[k, { a: { ...r } }]` becomes `[k, { a: _ref }]`, and
 * `a` is still read while iterating. Nothing hoisted before has to be
 * destructured first.
 */
function hoistFirstTarget<T extends t.LVal | t.PatternLike>(
  target: T,
  features: number,
  scope: Scope,
  hoist: Hoist,
): T | t.Identifier {
  if (target.type === "AssignmentPattern") {
    target.left = hoistFirstTarget(target.left, features, scope, hoist);
    // The default value is not named after the temporary
    if (target.left.type === "Identifier") {
      target.right = preventNamedEvaluation(target.right);
    }
    return target;
  }
  if (target.type === "ArrayPattern") {
    splitArrayPattern(target, features, scope, hoist);
    return target;
  }
  const prop =
    target.type === "ObjectPattern" && getLoweredValue(target, features);
  if (prop) {
    prop.value = hoistFirstTarget(
      prop.value as t.PatternLike,
      features,
      scope,
      hoist,
    );
    return target;
  }
  return replaceWithTemporary(target, scope, hoist);
}
