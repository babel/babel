import { template, types as t, traverse } from "@babel/core";
import type { File, NodePath, Scope, Visitor } from "@babel/core";
import { preventNamedEvaluation } from "@babel/helper-named-evaluation";

type State = {
  needsOuterBinding: boolean;
  /** The names of the sloppy block functions of the body, when needed. */
  blockFunctions?: Set<string>;
  scope: Scope;
};

// We can't use a symbol because this needs to always be the same, even if
// this package isn't deduped by npm.
const globalsUsageKey = "@babel/plugin-transform-parameters/globalsUsage";
const asyncWrapperKey = "@babel/plugin-transform-parameters/asyncWrapper";

const loweredKey = "@babel/plugin-transform-parameters/lowered";

/**
 * Record that @babel/plugin-transform-parameters transforms the file, in its
 * `pre` hook: default values and rest parameters are not supported natively.
 */
export function recordParametersLowering(file: File) {
  file.set(loweredKey, true);
}

/**
 * Whether the output can use default values and rest parameters. Without a
 * file, they are assumed to be unsupported.
 */
export function hasNativeParameters(path: NodePath): boolean {
  const file = (path.hub as { file?: File } | undefined)?.file;
  return !!file && !file.get(loweredKey);
}

interface GlobalsUsage {
  /** `arguments` is referenced outside of arrow functions */
  arguments: boolean;
  eval: boolean;
}

/**
 * Record whether the file reads `arguments` or calls `eval` at all. It must
 * be recorded before the file is transformed (in the `pre` hook of the
 * plugins): the output of the plugins reads `arguments`. Most files don't,
 * which saves traversing every function with non-simple parameters.
 */
export function recordArgumentsUsage(file: File) {
  if (file.get(globalsUsageKey) === undefined) {
    const { scope } = file;
    const usage: GlobalsUsage = {
      arguments: scope.hasGlobal("arguments"),
      eval: scope.hasGlobal("eval"),
    };
    file.set(globalsUsageKey, usage);
  }
}

export function getGlobalsUsage(path: NodePath): GlobalsUsage | undefined {
  return (path.hub as { file?: File } | undefined)?.file?.get(globalsUsageKey);
}

/**
 * Whether the body of the function contains a direct `eval` call, outside of
 * nested functions (whose `var` declarations don't reach it): it can declare
 * `var`s named like the parameters, which would conflict with the lexical
 * declarations initializing the parameters moved into the body.
 */
function hasDirectEval(path: NodePath<t.Function>): boolean {
  if (getGlobalsUsage(path)?.eval === false) return false;
  return t.traverseFast(path.node.body, findDirectEval);
}

function findDirectEval(node: t.Node) {
  if (t.isFunction(node)) return t.traverseFast.skip;
  if (
    t.isCallExpression(node) &&
    t.isIdentifier(node.callee, { name: "eval" })
  ) {
    return t.traverseFast.stop;
  }
}

/** Type annotations don't use or introduce "real" bindings. */
function isTypeAnnotation(path: NodePath): boolean {
  return (
    path.isTypeAnnotation() ||
    path.isTSTypeAnnotation() ||
    path.isTypeParameterDeclaration() ||
    path.isTSTypeParameterDeclaration()
  );
}

export const skipTypeAnnotationsVisitor = {
  "TypeAnnotation|TSTypeAnnotation|TypeParameterDeclaration|TSTypeParameterDeclaration"(
    path: NodePath,
  ) {
    path.skip();
  },
};

let iifeVisitor: Visitor<State>;
const getIIFEVisitor: () => Visitor<State> = () =>
  (iifeVisitor ??= traverse.explode({
    ...skipTypeAnnotationsVisitor,
    "ReferencedIdentifier|BindingIdentifier"(path, state) {
      const { scope, node } = path;
      const { name } = node;

      if (
        name !== "eval" &&
        !state.scope.hasOwnBinding(name) &&
        !(state.blockFunctions ??= getBlockFunctionNames(state.scope)).has(name)
      ) {
        return;
      }
      const binding = scope.getBinding(name);
      if (
        name === "eval" ||
        binding === state.scope.parent!.getBinding(name) ||
        // A rest element is not a scope: unlike in the other parameters, the
        // references of its pattern resolve to the declarations of the body.
        (binding?.scope === state.scope &&
          binding.kind !== "param" &&
          binding.kind !== "local")
      ) {
        state.needsOuterBinding = true;
        path.stop();
      }
    },
  }));

/**
 * The names of the sloppy functions declared in the blocks of a function body,
 * which also declares them as `var` (Annex B).
 */
export function getBlockFunctionNames(scope: Scope): Set<string> {
  const names = new Set<string>();
  const { body } = scope.path.node as t.Function;
  if (t.isBlockStatement(body) && !scope.path.isInStrictMode()) {
    for (const statement of body.body) {
      if (t.isFunctionDeclaration(statement)) continue;
      t.traverseFast(statement, node => {
        if (t.isFunctionDeclaration(node) && !node.async && !node.generator) {
          names.add(node.id!.name);
        }
        return t.isFunction(node) || t.isClass(node)
          ? t.traverseFast.skip
          : undefined;
      });
    }
  }
  return names;
}

/**
 * Whether the parameters reference a name declared by the function body,
 * which they can't see: the body must be moved into an IIFE, so that its
 * declarations don't shadow the outer binding for the parameters moved into
 * the body.
 */
export function referencesBodyDeclaration(
  params: NodePath[],
  scope: Scope,
): boolean {
  const state: State = { needsOuterBinding: false, scope };
  for (const param of params) {
    if (!param.isIdentifier()) param.traverse(getIIFEVisitor(), state);
    if (state.needsOuterBinding) break;
  }
  return state.needsOuterBinding;
}

/** The names bound by the parameters of a function. */
export function getParamNames(params: t.Node[]): Set<string> {
  return new Set(
    params.flatMap(param => Object.keys(t.getBindingIdentifiers(param))),
  );
}

/**
 * Replace a parameter pattern with a temporary, destructured by the returned
 * declaration at the beginning of the function body. The new parameter gets
 * what only a parameter can have: the type annotation of the pattern, its
 * `?` and its decorators.
 */
export function moveParamToTemporary(
  param: NodePath<t.ObjectPattern | t.ArrayPattern | t.Identifier>,
  scope: Scope,
  kind: "let" | "var",
): [t.VariableDeclaration, NodePath<t.Identifier>] {
  const uid = scope.generateUidIdentifier("ref");
  const newParam = t.cloneNode(uid);
  const { node } = param;
  newParam.typeAnnotation = node.typeAnnotation;
  node.typeAnnotation = null;
  if (node.optional) {
    newParam.optional = true;
    node.optional = null;
  }
  if (node.decorators) {
    newParam.decorators = node.decorators;
    node.decorators = null;
  }
  // The default value is not named after the temporary
  const { parentPath } = param;
  if (parentPath.isAssignmentPattern()) {
    parentPath.node.right = preventNamedEvaluation(parentPath.node.right);
  }
  const declaration = t.variableDeclaration(kind, [
    t.variableDeclarator(node, uid),
  ]);
  return [declaration, param.replaceWith(newParam)[0]];
}

/**
 * Whether the function redeclares its arguments object with `var arguments`,
 * which keeps its value (unlike in an arrow function, where it declares a
 * new binding).
 */
export function redeclaresArguments(fn: NodePath<t.Function>): boolean {
  return (
    !fn.isArrowFunctionExpression() &&
    fn.scope.getOwnBinding("arguments")?.kind === "var"
  );
}

/**
 * Whether a parameter is redeclared in the function body, which then has its
 * own binding for that name.
 */
export function isRedeclaredInBody(scope: Scope, name: string): boolean {
  return !!scope.getOwnBinding(name)?.constantViolations.some(
    violation =>
      // A lexical declaration with the same name is an early error
      violation.isVariableDeclarator() || violation.isFunctionDeclaration(),
  );
}

/**
 * The references and assignments of the parameter bindings that are in the
 * parameters: `owner` is the index of the parameter binding the name, `user`
 * the index of the parameter referencing it, and `deferred` whether the
 * reference is evaluated later, in a function or an instance field.
 */
export interface ParamReference {
  owner: number;
  user: number;
  deferred: boolean;
}

type Binding = NonNullable<ReturnType<Scope["getOwnBinding"]>>;

/**
 * Where a reference in the parameters of `fn` is evaluated: the index of
 * its parameter (`user`), and whether it is evaluated later (`deferred`).
 * Returns null for the references of the body, and of type annotations.
 */
export function getParamReferenceSite(
  reference: NodePath,
  fn: NodePath,
): Pick<ParamReference, "user" | "deferred"> | null {
  let deferred = false;
  let path: NodePath | null = reference;
  // Whether `path` is a decorator, or the parameter it decorates
  let decorator = false;
  for (; path && path.parentPath !== fn; path = path.parentPath) {
    // e.g. the Flow annotation `a: typeof b`
    if (isTypeAnnotation(path)) return null;
    const parent = path.parentPath;
    decorator =
      path.listKey === "decorators" ||
      (decorator &&
        (path.listKey === "params" ||
          path.key === "left" ||
          path.key === "parameter"));
    deferred ||=
      !!parent &&
      // Not the computed key of a method, its decorators or the decorators
      // of its parameters
      (parent.isFunction()
        ? path.key !== "key" && !decorator
        : path.key === "value" &&
          parent.isProperty() &&
          !parent.isObjectProperty() &&
          !parent.node.static);
  }
  return path?.listKey === "params"
    ? { user: path.key as number, deferred }
    : null;
}

function getBindingReferences(
  binding: Binding,
  fn: NodePath,
  owner: number,
): ParamReference[] {
  const references: ParamReference[] = [];
  for (const reference of [
    ...binding.referencePaths,
    ...binding.constantViolations,
  ]) {
    const site = getParamReferenceSite(reference, fn);
    if (site) references.push({ owner, ...site });
  }
  return references;
}

export function collectParamReferences(
  fn: NodePath<t.Function>,
): ParamReference[] {
  return fn.get("params").flatMap((param, owner) =>
    Object.keys(param.getBindingIdentifiers()).flatMap(name => {
      const binding = fn.scope.getOwnBinding(name);
      return binding ? getBindingReferences(binding, fn, owner) : [];
    }),
  );
}

/** Whether a statement becomes a directive when it starts a body. */
function isDirectiveLike(statement: t.Node | undefined): boolean {
  return (
    t.isExpressionStatement(statement) &&
    t.isStringLiteral(statement.expression)
  );
}

/**
 * Remove a statement that evaluates nothing, with its labels. Where a
 * statement is needed, an empty statement replaces it: as the body of a
 * `with` statement, and before a string that would become a directive as the
 * first statement of its body (or of the body a later plugin makes from its
 * block). The second case is left to a caller that puts statements before
 * the body, or moves it (`bodyChanges`, see `buildScopeIIFE`).
 */
export function removeStatement(
  path: NodePath<t.Statement>,
  bodyChanges = false,
) {
  let statement = path;
  while (statement.parentPath.isLabeledStatement()) {
    statement = statement.parentPath;
  }
  if (
    statement.parentPath.isWithStatement() ||
    (!bodyChanges &&
      statement.key === 0 &&
      isDirectiveLike((statement.container as t.Node[])[1]))
  ) {
    path.replaceWith(t.emptyStatement());
  } else {
    path.remove();
  }
}

export function collectShadowedParamsNames(
  param: NodePath<t.Function["params"][number]>,
  functionScope: Scope,
  shadowedParams: Set<string>,
) {
  for (const name of Object.keys(param.getBindingIdentifiers())) {
    const binding = functionScope.bindings[name];
    const constantViolations = binding?.constantViolations;
    if (constantViolations) {
      // The functions of the parameters see the parameter, not the variable
      // that the body declares: they can't be merged when it is assigned.
      let captured: boolean | undefined;
      const isCaptured = () =>
        (captured ??=
          constantViolations.some(
            violation =>
              !violation.isVariableDeclarator() || violation.node.init !== null,
          ) &&
          getBindingReferences(binding, functionScope.path, 0).some(
            reference => reference.deferred,
          ));
      for (const redeclarator of [...constantViolations]) {
        const node = redeclarator.node;
        // If a constant violation is a var or a function declaration,
        // we first check to see if it's a var without an init.
        // If so, we remove that declarator.
        // Otherwise, we have to wrap it in an IIFE.
        switch (node.type) {
          case "VariableDeclarator": {
            if (node.init === null && !isCaptured()) {
              const declaration =
                redeclarator.parentPath as NodePath<t.VariableDeclaration>;
              // The following uninitialized var declarators should not be removed
              // for (var x in {})
              // for (var x;;)
              if (
                !declaration.parentPath.isFor() ||
                declaration.parentPath.get("body") === declaration
              ) {
                if (declaration.node.declarations.length === 1) {
                  // The parameters are initialized before the body
                  removeStatement(declaration, true);
                } else {
                  redeclarator.remove();
                }
                // The scope is not always updated (e.g. when the declaration
                // was a clause of an `if` statement), and the parameters can
                // be collected again.
                const index = constantViolations.indexOf(redeclarator);
                if (index !== -1) constantViolations.splice(index, 1);
                break;
              }
            }

            shadowedParams.add(name);
            break;
          }
          case "FunctionDeclaration":
            shadowedParams.add(name);
            break;
        }
      }
    }
  }
}

interface RetainedState {
  /** The names of the retained parameters redeclared in the body */
  names: Set<string>;
  functionScope: Scope;
  shadowedParams: Set<string>;
}

let retainedVisitor: Visitor<RetainedState>;
const getRetainedVisitor: () => Visitor<RetainedState> = () =>
  (retainedVisitor ??= traverse.explode({
    ...skipTypeAnnotationsVisitor,
    // Assigned names too, e.g. `{ a = (value = 1) }`
    "ReferencedIdentifier|BindingIdentifier"(path, state) {
      const { name } = path.node;
      if (
        state.names.has(name) &&
        path.scope.getBinding(name) === state.functionScope.bindings[name]
      ) {
        state.shadowedParams.add(name);
      }
    },
  }));

/**
 * Collect into `shadowedParams` the names of the parameters staying in the
 * list (`retained`) that are redeclared by the body and referenced by the
 * moved parameters (`moved`): once in the body, they would see the body
 * declaration (e.g. a hoisted function, or for a closure, the variable that
 * the body assigns) instead of the parameter.
 */
export function collectRetainedShadowedParamsNames(
  retained: NodePath<t.Function["params"][number]>[],
  moved: NodePath<t.Function["params"][number]>[],
  functionScope: Scope,
  shadowedParams: Set<string>,
) {
  const names = new Set(
    [...getParamNames(retained.map(param => param.node))].filter(name =>
      isRedeclaredInBody(functionScope, name),
    ),
  );
  if (names.size === 0) return;
  const state: RetainedState = { names, functionScope, shadowedParams };
  for (const param of moved) {
    if (!param.isIdentifier()) param.traverse(getRetainedVisitor(), state);
  }
}

/** A sloppy block function named like a parameter: not hoisted (Annex B). */
function isParameterNamedFunction(
  node: t.Node,
  paramNames: ReadonlySet<string>,
): node is t.FunctionDeclaration & { id: t.Identifier } {
  return (
    t.isFunctionDeclaration(node) &&
    !node.async &&
    !node.generator &&
    !!node.id &&
    paramNames.has(node.id.name)
  );
}

/**
 * Whether a function named like a parameter is declared in a block (or an
 * `if` clause) of `body`, outside of nested functions: a cheap check before
 * traversing the body with paths.
 */
function hasBlockFunctionDeclaration(
  body: t.BlockStatement,
  paramNames: ReadonlySet<string>,
): boolean {
  return body.body.some(
    statement =>
      !t.isFunctionDeclaration(statement) &&
      t.traverseFast(statement, node =>
        isParameterNamedFunction(node, paramNames)
          ? t.traverseFast.stop
          : t.isFunction(node) || t.isClass(node)
            ? t.traverseFast.skip
            : undefined,
      ),
  );
}

/**
 * Sloppy block functions whose names are parameters do not create Annex B
 * `var` bindings. Once the body moves into an IIFE, preserve that exclusion
 * with lexical declarations around their original block. The function's own
 * block still shadows those declarations, so references keep their bindings.
 */
function preserveAnnexBParameterExclusions(
  body: NodePath<t.BlockStatement>,
  paramNames: ReadonlySet<string>,
): boolean {
  if (
    body.isInStrictMode() ||
    !hasBlockFunctionDeclaration(body.node, paramNames)
  ) {
    return false;
  }
  let modified = false;
  const protectedNodes = new WeakSet<t.Node>();
  const blockers = (statements: t.Statement[]) => {
    const names = new Set<string>();
    for (const statement of statements) {
      if (isParameterNamedFunction(statement, paramNames)) {
        names.add(statement.id.name);
      }
    }
    return names.size
      ? t.variableDeclaration(
          "let",
          [...names].map(name => t.variableDeclarator(t.identifier(name))),
        )
      : null;
  };
  body.traverse({
    Function(path) {
      if (path.isFunctionDeclaration() && path.parentPath.isIfStatement()) {
        const declaration = blockers([path.node]);
        if (declaration) {
          modified = true;
          path.replaceWith(
            t.blockStatement([declaration, t.blockStatement([path.node])]),
          );
        }
      }
      path.skip();
    },
    BlockStatement(path) {
      if (protectedNodes.has(path.node) || path.isInStrictMode()) return;
      const declaration = blockers(path.node.body);
      if (!declaration) return;
      modified = true;
      protectedNodes.add(path.node);
      path.replaceWith(t.blockStatement([declaration, path.node]));
    },
    SwitchStatement(path) {
      if (protectedNodes.has(path.node) || path.isInStrictMode()) return;
      const declaration = blockers(
        path.node.cases.flatMap(caseNode => caseNode.consequent),
      );
      if (!declaration) return;
      modified = true;
      protectedNodes.add(path.node);
      // The discriminant runs outside the switch's lexical environment.
      const discriminant = path.scope.generateUidIdentifier("discriminant");
      const init = t.variableDeclaration("const", [
        t.variableDeclarator(discriminant, path.node.discriminant),
      ]);
      path.node.discriminant = t.cloneNode(discriminant);
      path.replaceWith(
        t.blockStatement([init, t.blockStatement([declaration, path.node])]),
      );
    },
  });
  return modified;
}

/**
 * The declarations initializing the parameters moved into the body use
 * `let`: a sloppy block function named like one of them is not hoisted over
 * the declaration, like it isn't over a parameter (Annex B). When a direct
 * eval of the body could redeclare them with `var`, which would conflict
 * with lexical declarations, they use `var` instead and that exclusion is
 * kept with blockers around the block functions (see
 * preserveAnnexBParameterExclusions). So do the callers that can only declare
 * them with `var` (`needsVar`). Returns the kind, and whether blockers were
 * inserted (their blocks have new scopes).
 */
export function declareMovedParams(
  path: NodePath<t.Function>,
  names: ReadonlySet<string>,
  needsVar = false,
): { kind: "let" | "var"; blockers: boolean } {
  if (!needsVar && !hasDirectEval(path)) {
    return { kind: "let", blockers: false };
  }
  path.ensureBlock();
  return {
    kind: "var",
    blockers: preserveAnnexBParameterExclusions(
      path.get("body") as NodePath<t.BlockStatement>,
      names,
    ),
  };
}

/**
 * The statements initializing a rest parameter that the other parameters
 * reference: at the beginning of the body, they stay before the IIFE it is
 * moved into, in the scope of those parameters.
 */
export const restInitStatements = new WeakSet<t.Statement>();

function takeRestInitStatements(body: t.Statement[]): t.Statement[] {
  let count = 0;
  while (count < body.length && restInitStatements.has(body[count])) count++;
  return body.splice(0, count);
}

function buildScopeIIFE(shadowedParams: Set<string>, body: t.BlockStatement) {
  const args = [];
  const params = [];
  // A string left first by a removed declaration would become a directive
  if (isDirectiveLike(body.body[0])) body.body.unshift(t.emptyStatement());

  for (const name of shadowedParams) {
    // We create them twice; the other option is to use t.cloneNode
    args.push(t.identifier(name));
    params.push(t.identifier(name));
  }

  return t.returnStatement(
    t.callExpression(t.arrowFunctionExpression(params, body), args),
  );
}

/**
 * Move the body of the function into an IIFE called with the parameters it
 * redeclares (`shadowedParams`), after the statements of `before`: its
 * declarations don't shadow the outer bindings for the parameters moved
 * before it. `paramNames` are the names bound by the original parameters,
 * which a caller that already changed them must pass.
 * Generators and async functions initialize their parameters when they are
 * called: the IIFE takes over the generator or async nature of the function.
 * Returns the path of the IIFE callee (an arrow function, unless it had to
 * be converted to a function expression), and the statement list where the
 * parameters are initialized, before the IIFE: the body of the function, or
 * of the `try` statement rejecting the errors of an async function. When the
 * body of an async function is already in an IIFE, the new one is created in
 * that `try` statement.
 */
export function wrapBodyInScopeIIFE(
  path: NodePath<t.Function>,
  shadowedParams: Set<string>,
  paramNames: ReadonlySet<string> = getParamNames(path.node.params),
  before: t.Statement[] = [],
): {
  callee: NodePath<t.ArrowFunctionExpression | t.FunctionExpression>;
  init: t.Statement[];
} {
  path.ensureBlock();
  const path2 = path as NodePath<t.Function & { body: t.BlockStatement }>;
  const { node } = path2;
  const { async, generator } = node;

  // The body becomes the body of the IIFE, whose parameters are only the
  // shadowed ones: its block functions named like the other parameters
  // would be hoisted (Annex B).
  preserveAnnexBParameterExclusions(path2.get("body"), paramNames);
  // The aliases of `this`, `arguments`... declared by previous arrow function
  // conversions move into the IIFE with the body: forget them, so that the
  // next conversion declares its own in the function.
  if (path.data) {
    for (const key of Object.keys(path.data)) {
      if (key.startsWith("binding:")) path.setData(key, undefined);
    }
  }
  // The arguments object redeclared by `var arguments` is passed to the IIFE
  // as a parameter of that name.
  if (redeclaresArguments(path)) {
    shadowedParams = new Set(shadowedParams).add("arguments");
  }
  const wrapperBlock = getAsyncWrapper(path2.get("body"))?.get("block");
  if (wrapperBlock) {
    const { body } = wrapperBlock.node;
    wrapperBlock.set("body", [
      ...before,
      ...takeRestInitStatements(body),
      buildScopeIIFE(shadowedParams, t.blockStatement(body)),
    ]);
    const statements = wrapperBlock.get("body");
    const callee = statements[statements.length - 1].get(
      "argument.callee",
    ) as NodePath<t.ArrowFunctionExpression>;
    return { callee, init: wrapperBlock.node.body };
  }
  path.set(
    "body",
    t.blockStatement([
      ...before,
      ...takeRestInitStatements(node.body.body),
      buildScopeIIFE(shadowedParams, node.body),
    ]),
  );
  const statements = path2.get("body.body");
  const callee = statements[statements.length - 1].get(
    "argument.callee",
  ) as NodePath<t.ArrowFunctionExpression | t.FunctionExpression>;
  if (!generator && !async) return { callee, init: node.body.body };

  // This is an IIFE, so we don't need to worry about the noNewArrows assumption
  (callee as NodePath<t.ArrowFunctionExpression>).arrowFunctionToExpression();
  callee.node.generator = generator;
  callee.node.async = async;
  node.generator = false;
  node.async = false;
  if (!async || generator) return { callee, init: node.body.body };

  // If the initialization of a parameter throws, it must reject asynchronously.
  const tryStatement = template.statement.ast`
    try {
      ${node.body.body}
    } catch (e) {
      return Promise.reject(e);
    }
  ` as t.TryStatement;
  // Marked on the node: the function may get another path before the
  // parameters of the list are moved, e.g. when its class is transformed.
  tryStatement.extra = { [asyncWrapperKey]: true };
  node.body = t.blockStatement([tryStatement]);
  return { callee, init: tryStatement.block.body };
}

/**
 * The `try` statement rejecting the errors of the parameters of an async
 * function, whose body was moved into an IIFE by `wrapBodyInScopeIIFE`, in
 * the statements of `body`, the body of the function.
 */
function getAsyncWrapper(
  body: NodePath<t.BlockStatement>,
): NodePath<t.TryStatement> | undefined {
  return body
    .get("body")
    .find(statement => statement.node.extra?.[asyncWrapperKey]) as
    NodePath<t.TryStatement> | undefined;
}

/**
 * The block whose start initializes the parameters of `path`: its body, or
 * the `try` statement of an async function whose body was moved into an
 * IIFE, rejecting the errors of their initialization.
 */
export function getParamsInitBlock(
  path: NodePath<t.Function>,
): NodePath<t.BlockStatement> {
  path.ensureBlock();
  const body = path.get("body") as NodePath<t.BlockStatement>;
  return getAsyncWrapper(body)?.get("block") ?? body;
}
