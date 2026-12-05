import {
  template,
  traverse,
  types as t,
  type NodePath,
  type Scope,
} from "@babel/core";
import convertFunctionRest from "./rest.ts";
import { buildNamedDefault } from "@babel/helper-named-evaluation";

import {
  collectRetainedShadowedParamsNames,
  collectParamReferences,
  collectShadowedParamsNames,
  declareMovedParams,
  getGlobalsUsage,
  getParamNames,
  getParamsInitBlock,
  hasNativeParameters,
  isRedeclaredInBody,
  moveParamToTemporary,
  redeclaresArguments,
  referencesBodyDeclaration,
  wrapBodyInScopeIIFE,
  type ParamReference,
} from "./shadow-utils.ts";

const buildDefaultParam = template.statement(`
  let VARIABLE_NAME =
    ARGUMENTS.length > ARGUMENT_KEY && ARGUMENTS[ARGUMENT_KEY] !== undefined ?
      ARGUMENTS[ARGUMENT_KEY]
    :
      DEFAULT_VALUE;
`);

const buildLooseDefaultParam = template.statement(`
  if (ASSIGNMENT_IDENTIFIER === UNDEFINED) {
    ASSIGNMENT_IDENTIFIER = DEFAULT_VALUE;
  }
`);

const buildLooseDestructuredDefaultParam = template.statement(`
  let ASSIGNMENT_IDENTIFIER = PARAMETER_NAME === UNDEFINED ? DEFAULT_VALUE : PARAMETER_NAME ;
`);

const buildSafeArgumentsAccess = template.statement(`
  let $0 = $2.length > $1 ? $2[$1] : undefined;
`);

const buildArgumentsCopy = template.statement(`
  let $0 = Array.prototype.slice.call(arguments);
`);

const buildUnmappedArguments = template.statement(
  `
    arguments = function () {
      "use strict";
      return arguments;
    }.apply(void 0, arguments);
  `,
  { sourceType: "script" },
);

/** Whether a default can be evaluated earlier without effects or errors. */
export function isDefaultEvaluationObservable(
  node: t.Node,
  scope: Scope,
): boolean {
  return !scope.isPure(node) || isPureEvaluationObservable(node, scope);
}

/**
 * Whether reordering a pure expression is observable: `isPure` accepts the
 * reads of bindings, conversions that could run user code, and expressions
 * that throw.
 */
function isPureEvaluationObservable(node: t.Node, scope: Scope): boolean {
  if (t.isPureish(node)) return false;
  if (t.isIdentifier(node)) {
    // Even a constant binding may still be in its TDZ. Only `undefined`,
    // `NaN` and `Infinity` are pure without a binding.
    return scope.hasBinding(node.name, { noGlobals: true });
  }
  if (t.isUnaryExpression(node)) {
    const { operator, argument } = node;
    if (operator === "void" || operator === "typeof" || operator === "!") {
      return isPureEvaluationObservable(argument, scope);
    }
    // Converting a primitive literal to a number doesn't run user code, but
    // `+1n` throws. `throw x` always throws.
    return !(
      (operator === "-" || operator === "+" || operator === "~") &&
      t.isLiteral(argument) &&
      !t.isRegExpLiteral(argument) &&
      !t.isTemplateLiteral(argument) &&
      !(operator === "+" && t.isBigIntLiteral(argument))
    );
  }
  if (t.isArrayExpression(node)) {
    return node.elements.some(
      element => element && isPureEvaluationObservable(element, scope),
    );
  }
  if (t.isObjectExpression(node)) {
    return node.properties.some(
      prop =>
        !t.isObjectProperty(prop) ||
        prop.computed ||
        isPureEvaluationObservable(prop.value, scope),
    );
  }
  if (t.isSequenceExpression(node)) {
    return node.expressions.some(expr =>
      isPureEvaluationObservable(expr, scope),
    );
  }
  if (t.isTemplateLiteral(node)) {
    // Converting a primitive to a string doesn't run user code
    return node.expressions.some(
      expr =>
        !(
          t.isLiteral(expr) ||
          t.isIdentifier(expr) ||
          t.isUnaryExpression(expr)
        ) ||
        t.isRegExpLiteral(expr) ||
        isPureEvaluationObservable(expr, scope),
    );
  }
  return true;
}

/**
 * Whether destructuring `target` (a parameter, or an element of a pattern)
 * can run user code besides reading the value, or read bindings that user
 * code could modify: default values, computed keys, member expression
 * targets, the property reads and null check of object patterns, and the
 * iteration of array patterns, unless the caller keeps those native anyway
 * (`nativeArrays`).
 */
export function isPatternEvaluationObservable(
  target: t.Node,
  scope: Scope,
  nativeArrays = false,
): boolean {
  switch (target.type) {
    case "Identifier":
    case "VoidPattern":
      return false;
    case "AssignmentPattern":
      return (
        isDefaultEvaluationObservable(target.right, scope) ||
        isPatternEvaluationObservable(target.left, scope, nativeArrays)
      );
    case "RestElement":
      return isPatternEvaluationObservable(
        target.argument,
        scope,
        nativeArrays,
      );
    case "ArrayPattern":
      return (
        !nativeArrays ||
        target.elements.some(
          element =>
            element && isPatternEvaluationObservable(element, scope, true),
        )
      );
    default:
      return true;
  }
}

// Whether a function reads its own `arguments` object (also through arrow
// functions, or a direct `eval`).
interface ArgumentsUsage {
  fn: NodePath<t.Function>;
  /** Elements of `arguments` are read: mapped to the parameters. */
  readsElements: boolean;
  /**
   * `arguments` is written, or escapes: as a whole, or through a direct
   * `eval`; or its `callee` is read, which throws when it is unmapped. The
   * mapping is observable.
   */
  escapes: boolean;
}

const argumentsVisitor = traverse.visitors.environmentVisitor<ArgumentsUsage>({
  ReferencedIdentifier(path, state) {
    const { name } = path.node;
    if (name === "eval") {
      if (path.key === "callee" && path.parentPath.isCallExpression()) {
        state.escapes = true;
        path.stop();
      }
      return;
    }
    if (
      name !== "arguments" ||
      shadowsArguments(path.scope.getBinding("arguments"), state.fn)
    ) {
      return;
    }
    const { parentPath } = path;
    if (
      parentPath.isMemberExpression({ object: path.node }) &&
      !exposesArguments(parentPath)
    ) {
      const { property, computed } = parentPath.node;
      const key = computed
        ? t.isStringLiteral(property) && property.value
        : t.isIdentifier(property) && property.name;
      // `arguments.length` is not mapped
      if (key === "length") return;
      // `callee` is a throwing accessor of unmapped arguments objects
      if (key !== "callee") {
        state.readsElements = true;
        return;
      }
    }
    state.escapes = true;
    path.stop();
  },
});

/**
 * Whether `arguments` escapes through a member expression: an element is
 * assigned, updated or deleted, or called with `arguments` as `this`.
 */
function exposesArguments(path: NodePath<t.MemberExpression>): boolean {
  const { parentPath, node } = path;
  if (parentPath.isCallExpression() || parentPath.isOptionalCallExpression()) {
    return parentPath.node.callee === node;
  }
  // A member expression can only be the tag
  if (parentPath.isTaggedTemplateExpression()) return true;
  if (
    parentPath.isAssignmentExpression() ||
    parentPath.isAssignmentPattern() ||
    parentPath.isForXStatement()
  ) {
    return parentPath.node.left === node;
  }
  if (parentPath.isObjectProperty()) {
    return (
      parentPath.node.value === node && parentPath.parentPath.isObjectPattern()
    );
  }
  return (
    parentPath.isUpdateExpression() ||
    parentPath.isUnaryExpression({ operator: "delete" }) ||
    parentPath.isArrayPattern() ||
    parentPath.isRestElement()
  );
}

/** Whether `binding` shadows the `arguments` object of `fn`. */
function shadowsArguments(
  binding: Scope["bindings"][string] | undefined,
  fn: NodePath<t.Function>,
) {
  if (!binding) return false;
  return binding.scope === fn.scope
    ? ["param", "hoisted", "let", "const"].includes(binding.kind)
    : binding.scope.path.isDescendant(fn);
}

/**
 * In sloppy mode, a function whose parameter list is simple
 * (IsSimpleParameterList) has a mapped `arguments` object: assigning a
 * parameter changes the corresponding element, and conversely. Functions with
 * default, rest or destructuring parameters have an unmapped `arguments`
 * object. This returns whether a function with such parameters could observe
 * the mapping once its parameter list is simple: `arguments` is written or
 * escapes, its `callee` is read (an accessor throwing a TypeError when it is
 * unmapped), or its elements are read while a parameter is assigned.
 */
export function readsMappedArguments(path: NodePath<t.Function>): boolean {
  if (path.isArrowFunctionExpression()) return false;
  const usage = getGlobalsUsage(path);
  // The references to the arguments object redeclared by `var arguments`
  // are not global
  if (usage && !usage.arguments && !usage.eval && !redeclaresArguments(path)) {
    return false;
  }
  if (path.isInStrictMode()) return false;
  // A direct eval also reads the explicit binding when `arguments` is shadowed.
  if (shadowsArguments(path.scope.getOwnBinding("arguments"), path))
    return false;
  const state: ArgumentsUsage = {
    fn: path,
    readsElements: false,
    escapes: false,
  };
  path.traverse(argumentsVisitor, state);
  if (state.escapes) return true;
  if (!state.readsElements) return false;
  // Only the parameters staying in the list are mapped: identifiers. Their
  // assignments include redeclarations, which are moved out of the way.
  const { scope } = path;
  return path.node.params.some(
    param =>
      t.isIdentifier(param) &&
      param.name !== "this" &&
      (scope.getOwnBinding(param.name)?.constantViolations.length ?? 0) > 0,
  );
}

function findArgumentsReference(node: t.Node) {
  if (
    t.isIdentifier(node, { name: "arguments" }) ||
    t.isIdentifier(node, { name: "eval" })
  ) {
    return t.traverseFast.stop;
  }
}

/**
 * The index of the first parameter whose initializer can modify the
 * arguments object (e.g. `arguments[1] = 0`, also through an alias or a
 * direct `eval`) before a following parameter is read from it, in the
 * function body, or -1. Those reads must use a copy of the arguments taken
 * before that parameter is initialized. Parameters with a default value,
 * and the ones after them, are read from `arguments` unless
 * `ignoreFunctionLength` is set; a rest parameter always is.
 */
export function findArgumentsWriter(
  path: NodePath<t.Function>,
  ignoreFunctionLength: boolean,
): number {
  // The `arguments` of an arrow function is the one of its parent
  if (path.isArrowFunctionExpression()) return -1;
  const { params } = path.node;
  let writer = -1;
  let optional = false;
  for (let i = 0; i < params.length; i++) {
    const param = params[i];
    if (
      writer !== -1 &&
      (t.isRestElement(param) ||
        (!ignoreFunctionLength && (optional || t.isAssignmentPattern(param))))
    ) {
      return writer;
    }
    if (t.isAssignmentPattern(param)) optional = true;
    if (
      writer === -1 &&
      // An identifier, even with a type annotation, runs no code. Since a
      // writer is never an identifier, convertFunctionParams declares the
      // copy that convertFunctionRest reads.
      !t.isIdentifier(param) &&
      t.traverseFast(param, findArgumentsReference)
    ) {
      writer = i;
    }
  }
  return -1;
}

/** Whether a parameter is an identifier, or the rest of one. */
function isPlainName(param: t.Node): boolean {
  return t.isIdentifier(t.isRestElement(param) ? param.argument : param);
}

/**
 * Keep the `arguments` object of a function whose parameter list was made
 * simple unmapped. A strict function creates an unmapped arguments object,
 * including its throwing `callee` accessor. Copy the arguments before any
 * parameter initialization or body code can observe or modify them.
 *
 * Keep the parameter bindings: replacing them with lexical declarations would
 * prevent a sloppy direct eval from redeclaring them. Callers must move body
 * function declarations that redeclare parameters into an IIFE first, so they
 * do not overwrite entries of the original mapped arguments object.
 */
export function unmapArguments(path: NodePath<t.Function>) {
  if (!path.node.params.every(param => t.isIdentifier(param))) return null;
  path.ensureBlock();
  // Run before the aliases of `arguments` inserted when converting the IIFE.
  const statement = Object.assign(buildUnmappedArguments(), { _blockHoist: 3 });
  return (path.get("body") as NodePath<t.BlockStatement>).unshiftContainer(
    "body",
    statement,
  );
}

// `shouldTransformParam`, `replaceRestElement` and `noNewArrows` are used by
// @babel/helper-create-destructuring-plugin, which only moves some parameters
// into the function body. `keepArgumentsUnmapped` is computed when omitted:
// callers that already changed the parameters must pass it, and so must
// callers that converted the rest parameter with `argumentsCopy` (see
// findArgumentsWriter), which is declared here.
// Without @babel/plugin-transform-parameters, the default values moved into
// the body are not read from `arguments`: `b = 1` becomes `_b = void 0`,
// which keeps the length of the function, and rest parameters are kept.
export default function convertFunctionParams(
  path: NodePath<t.Function>,
  ignoreFunctionLength: boolean | void,
  shouldTransformParam?: (index: number) => boolean,
  replaceRestElement?: (
    path: NodePath<t.Function>,
    paramPath: NodePath<t.Function["params"][number]>,
    transformedRestNodes: t.Statement[],
    declarationKind: "let" | "var",
  ) => void,
  noNewArrows: boolean = true,
  keepArgumentsUnmapped?: boolean,
  argumentsCopy?: t.Identifier | null,
) {
  if (path.node.params.every(param => t.isIdentifier(param))) {
    // Rest lowering can leave only identifiers. Body function declarations
    // must still be isolated before copying the mapped arguments object.
    if (
      !keepArgumentsUnmapped ||
      !t.isBlockStatement(path.node.body) ||
      !path.node.body.body.some(
        statement =>
          t.isFunctionDeclaration(statement) &&
          path.node.params.some(param =>
            t.isIdentifier(param, { name: statement.id?.name }),
          ),
      )
    ) {
      return false;
    }
  }

  // Read before `arguments` accesses are added for the moved parameters
  keepArgumentsUnmapped ??= readsMappedArguments(path);

  const nativeDefaults = hasNativeParameters(path);
  const isLooseFunctionLength =
    ignoreFunctionLength ||
    (!nativeDefaults && t.isMethod(path.node, { kind: "set" }));
  /** Whether the default values are read from `arguments`. */
  const readsDefaults = !isLooseFunctionLength && !nativeDefaults;

  // Computed before `path` is converted from an arrow function below, which
  // would make its `arguments` its own. The parameter that can modify the
  // arguments object, and the following ones, are moved after the copy.
  let copyFrom = -1;
  if (argumentsCopy === undefined) {
    if (!nativeDefaults) {
      copyFrom = findArgumentsWriter(path, isLooseFunctionLength);
    }
    argumentsCopy =
      copyFrom === -1 ? null : path.scope.generateUidIdentifier("arguments");
  }

  // Besides the parameters the caller asks for, we must move the parameters
  // that would otherwise be evaluated before a parameter moved into the body,
  // and the ones following a default value read from `arguments`.
  let shouldTransform: boolean[] = [];
  // The parameters read by a parameter moved into the body before them, in
  // their TDZ: they are declared after it, even identifiers.
  let readEarly: boolean[] = [];
  let readsArguments = false;
  // The parameters referencing a binding moved into the body, which they
  // would not see from the list: they are moved too.
  const forced = new Set<number>();
  const paramNodes = path.node.params;
  const functionScope = path.scope;
  // Not needed for most functions whose parameters all move
  let references: ParamReference[] | undefined;
  const getReferences = () => (references ??= collectParamReferences(path));
  // Whether the other parameters reference the identifier of the rest
  // parameter, which convertFunctionRest then declares after them. Computed
  // before a pattern is replaced with a temporary identifier.
  const lastParam = paramNodes[paramNodes.length - 1];
  const restReferenced =
    t.isRestElement(lastParam) &&
    t.isIdentifier(lastParam.argument) &&
    getReferences().some(
      ref => ref.owner === paramNodes.length - 1 && ref.user !== ref.owner,
    );
  /** `a = 1`, which becomes `if (a === undefined) a = 1` in the body. */
  const isLooseDefault = (param: t.Node) =>
    !!isLooseFunctionLength &&
    t.isAssignmentPattern(param) &&
    t.isIdentifier(param.left);
  const pickMovedParams = () => {
    for (;;) {
      shouldTransform = [];
      readEarly = [];
      readsArguments = false;
      let moved = false;
      paramNodes.forEach((param, i) => {
        const isName = isPlainName(param);
        const moves =
          // A native identifier only moves when it is read early
          !(nativeDefaults && isName) &&
          (forced.has(i) ||
            readsArguments ||
            !shouldTransformParam ||
            shouldTransformParam(i) ||
            (copyFrom !== -1 && i >= copyFrom) ||
            (moved && isPatternEvaluationObservable(param, functionScope)));
        // Read by a moved parameter, not by its closures: they run after
        // this one is initialized. The other moved parameters, and the ones
        // read from `arguments`, are already declared in order.
        readEarly[i] =
          moved &&
          !readsArguments &&
          (!moves || isName || isLooseDefault(param)) &&
          getReferences().some(
            ref =>
              ref.owner === i &&
              ref.user < i &&
              !ref.deferred &&
              shouldTransform[ref.user],
          );
        shouldTransform[i] = moves || readEarly[i];
        if (shouldTransform[i]) {
          moved = true;
          if (readsDefaults && t.isAssignmentPattern(param)) {
            readsArguments = true;
          }
        }
      });
      if (!shouldTransform.includes(false)) break;
      const conflict = getReferences().find(
        ref =>
          shouldTransform[ref.owner] &&
          !shouldTransform[ref.user] &&
          // Its default value moves, but the identifier stays in the list
          !(isLooseDefault(paramNodes[ref.owner]) && !readEarly[ref.owner]),
      );
      if (!conflict || forced.has(conflict.user)) break;
      forced.add(conflict.user);
    }
  };
  pickMovedParams();

  let prologue: t.Statement | undefined;
  if (readsArguments && path.isArrowFunctionExpression()) {
    path = path.arrowFunctionToExpression({
      allowInsertArrowWithRest: false,
      noNewArrows,
    }) as NodePath<t.FunctionExpression>;
    // The parameters must be initialized after `_newArrowCheck(this, _this)`
    if (!noNewArrows) {
      prologue = path.node.body.body.shift();
    }
  }

  const params = path.get("params");
  const { node, scope } = path;

  // Skip the TypeScript `this` parameter when reading `arguments`
  const argumentsOffset = t.isIdentifier(node.params[0], { name: "this" })
    ? 1
    : 0;

  const body: t.Statement[] = [];
  const argumentsId = () =>
    argumentsCopy ? t.cloneNode(argumentsCopy) : t.identifier("arguments");
  const paramNames = getParamNames(node.params);
  const shadowedParams = new Set<string>();
  // While the parameters staying in the list have expressions (e.g. a default
  // value), the body declarations redeclaring them are separate bindings,
  // initialized with their values: they are kept. Otherwise, they become the
  // same bindings, as for the moved parameters.
  const movedParams: typeof params = [];
  const retainedParams: typeof params = [];
  params.forEach((param, i) =>
    (shouldTransform[i] ? movedParams : retainedParams).push(param),
  );
  const keepsParameterExpressions = retainedParams.some(
    param => !param.isIdentifier(),
  );
  for (const param of keepsParameterExpressions ? movedParams : params) {
    collectShadowedParamsNames(param, scope, shadowedParams);
  }
  if (keepsParameterExpressions) {
    collectRetainedShadowedParamsNames(
      retainedParams,
      movedParams,
      scope,
      shadowedParams,
    );
  }
  const needsIIFE =
    node.generator ||
    shadowedParams.size > 0 ||
    referencesBodyDeclaration(params, scope);
  if (needsIIFE && keepsParameterExpressions) {
    if (nativeDefaults && node.async && !node.generator) {
      // The IIFE takes over the async nature of the function: the parameters
      // staying in the list would throw synchronously. Move them all.
      for (const param of retainedParams) {
        collectShadowedParamsNames(param, scope, shadowedParams);
      }
      params.forEach((_, i) => forced.add(i));
      pickMovedParams();
    } else {
      // The body declarations redeclaring the parameters staying in the list
      // move into the IIFE, which is passed their values.
      for (const name of getParamNames(retainedParams.map(p => p.node))) {
        if (isRedeclaredInBody(scope, name)) shadowedParams.add(name);
      }
    }
  }
  // The IIFE isolates the body, and its direct eval, from the declarations.
  const declarationKind = needsIIFE
    ? "let"
    : declareMovedParams(path, paramNames).kind;

  if (argumentsCopy) {
    const copy = buildArgumentsCopy([t.cloneNode(argumentsCopy)]);
    (copy as t.VariableDeclaration).kind = declarationKind;
    body.push(copy);
  }

  let firstOptionalIndex = null;
  let restNodes: t.Statement[] | undefined;

  for (let i = 0; i < params.length; i++) {
    const param = params[i];

    if (!shouldTransform[i]) continue;

    // Read early: declared after the parameters reading it
    const movesName = readEarly[i] && isPlainName(param.node);
    const transformedRestNodes: t.Statement[] = [];
    if (replaceRestElement) {
      replaceRestElement(path, param, transformedRestNodes, declarationKind);
    }

    const paramIsAssignmentPattern = param.isAssignmentPattern();
    if (paramIsAssignmentPattern && (isLooseFunctionLength || nativeDefaults)) {
      const left = param.get("left");
      const right = param.get("right");

      const undefinedNode = t.buildUndefinedNode();

      if (left.isIdentifier() && isLooseFunctionLength && !readEarly[i]) {
        body.push(
          buildLooseDefaultParam({
            ASSIGNMENT_IDENTIFIER: t.cloneNode(left.node),
            DEFAULT_VALUE: right.node,
            UNDEFINED: undefinedNode,
          }),
        );
        if (param.node.decorators) {
          left.node.decorators = param.node.decorators;
        }
        param.replaceWith(left.node);
      } else if (
        left.isIdentifier() ||
        left.isObjectPattern() ||
        left.isArrayPattern()
      ) {
        const paramName = scope.generateUidIdentifier(
          isLooseFunctionLength
            ? undefined
            : left.isIdentifier()
              ? left.node.name
              : "ref",
        );
        const defNode = buildLooseDestructuredDefaultParam({
          ASSIGNMENT_IDENTIFIER: left.node,
          // The conditional expression would not name an identifier
          DEFAULT_VALUE: buildNamedDefault(left.node, right.node, name =>
            path.hub.addHelper(name),
          ),
          PARAMETER_NAME: t.cloneNode(paramName),
          UNDEFINED: undefinedNode,
        }) as t.VariableDeclaration;
        defNode.kind = declarationKind;
        body.push(defNode);
        // `= void 0` keeps the length of the function
        const newParam = isLooseFunctionLength
          ? paramName
          : t.assignmentPattern(paramName, t.buildUndefinedNode());
        if (param.node.decorators) {
          newParam.decorators = param.node.decorators;
        }
        param.replaceWith(newParam);
      }
    } else if (paramIsAssignmentPattern) {
      if (firstOptionalIndex === null) firstOptionalIndex = i;

      const left = param.get("left");
      const right = param.get("right");

      const defNode = buildDefaultParam({
        VARIABLE_NAME: left.node,
        // The conditional expression would not name it
        DEFAULT_VALUE: buildNamedDefault(left.node, right.node, name =>
          path.hub.addHelper(name),
        ),
        ARGUMENT_KEY: t.numericLiteral(i - argumentsOffset),
        ARGUMENTS: argumentsId(),
      }) as t.VariableDeclaration;
      defNode.kind = declarationKind;
      body.push(defNode);
    } else if (param.isRestElement()) {
      // The rest parameter is usually converted before calling this function,
      // but callers that only transform some parameters may keep it. It must
      // be converted if the parameters are cut off below. Otherwise only its
      // pattern is moved, destructured after the parameters moved into the
      // body.
      if (firstOptionalIndex !== null) {
        restNodes = transformedRestNodes;
        continue;
      }
      const argument = param.get("argument");
      if (
        argument.isObjectPattern() ||
        argument.isArrayPattern() ||
        (movesName && argument.isIdentifier())
      ) {
        body.push(moveParamToTemporary(argument, scope, declarationKind)[0]);
      }
    } else if (firstOptionalIndex !== null) {
      const defNode = buildSafeArgumentsAccess([
        param.node,
        t.numericLiteral(i - argumentsOffset),
        argumentsId(),
      ]) as t.VariableDeclaration;
      defNode.kind = declarationKind;
      body.push(defNode);
    } else if (
      param.isObjectPattern() ||
      param.isArrayPattern() ||
      (movesName && param.isIdentifier())
    ) {
      body.push(moveParamToTemporary(param, scope, declarationKind)[0]);
    }

    body.push(...transformedRestNodes);
  }

  if (restNodes) {
    // The destructuring of the rest parameter happens after it is initialized
    path.ensureBlock();
    const bodyNode = node.body as t.BlockStatement;
    bodyNode.body.unshift(...restNodes);
    // `convertFunctionRest` needs the binding of the new rest parameter. The
    // scope must not be crawled here: the parameters moved into the body are
    // not declared yet, and their references would resolve to outer bindings.
    scope.registerBinding("param", params[params.length - 1]);
    if (needsIIFE) {
      // The IIFE wrapping the body is passed the parameters it redeclares:
      // like the other parameters, the rest parameter is initialized before
      // it, not inside.
      convertFunctionRest(path, body, argumentsId(), restReferenced);
      body.push(
        ...bodyNode.body.splice(
          bodyNode.body.indexOf(restNodes[0]),
          restNodes.length,
        ),
      );
    } else {
      convertFunctionRest(path, undefined, argumentsId(), restReferenced);
    }
  }

  // we need to cut off all trailing parameters
  if (firstOptionalIndex !== null) {
    node.params = node.params.slice(0, firstOptionalIndex);
  }

  // ensure it's a block, useful for arrow functions
  path.ensureBlock();
  const path2 = path as NodePath<typeof path.node & { body: t.BlockStatement }>;

  if (needsIIFE) {
    const { callee } = wrapBodyInScopeIIFE(
      path,
      shadowedParams,
      paramNames,
      body,
    );
    // We inject an arrow and then transform it to a normal function, to be
    // sure that we correctly handle this and arguments. The `super()` calls
    // of a derived constructor would need an arrow function with a rest
    // parameter, which can't be compiled without compiling classes.
    if (
      callee.isArrowFunctionExpression() &&
      !(
        path.isClassMethod({ kind: "constructor" }) &&
        path.parentPath.parentPath.node.superClass
      )
    ) {
      // This is an IIFE, so we don't need to worry about the noNewArrows assumption
      callee.arrowFunctionToExpression();
    }
  } else {
    getParamsInitBlock(path).unshiftContainer("body", body);
  }

  if (prologue) path2.get("body").unshiftContainer("body", prologue);

  if (keepArgumentsUnmapped) unmapArguments(path);

  return true;
}
