import { types as t } from "@babel/core";
import type { NodePath, PluginPass, Scope, Visitor } from "@babel/core";
import { isAnonymousFunctionDefinition } from "@babel/helper-named-evaluation";
import {
  isTransparentExprWrapper,
  skipTransparentExprWrapperNodes,
} from "@babel/helper-skip-transparent-expression-wrappers";
import { removeStatement } from "@babel/plugin-transform-parameters";
import {
  FEATURES,
  getResolvedOptions,
  versionKey,
  type ResolvedOptions,
} from "./features.ts";
import { transformFunctionParams } from "./function-params.ts";
import { Lowering, StepKind, type Step } from "./lowering.ts";
import {
  finishObjectSpreadLoop,
  transformObjectSpread,
} from "./object-spread.ts";
import {
  collectForXHeadScopeInfo,
  collectScopeInfo,
  pushHoistedVars,
  registerReplacement,
  trackDeclaredBindings,
} from "./scope.ts";
import {
  hasPrivateClassElement,
  isCompletionObservable,
  isValueUsed,
  keepsCompletionValue,
  markTemporary,
  needsLowering,
  unshiftCatchClauseBody,
  unshiftForXStatementBody,
} from "./util.ts";

/** The expression evaluating a step that is not a temporary declaration. */
function stepToExpression(
  step: Exclude<Step, { kind: StepKind.Temp }>,
): t.Expression {
  return step.kind === StepKind.Bind
    ? t.assignmentExpression("=", step.target, step.init!)
    : step.expression;
}

/**
 * The statements replacing a destructuring assignment statement, located
 * where it was.
 */
function buildAssignmentStatements(
  steps: Step[],
  loc: t.SourceLocation | null | undefined,
): t.Statement[] {
  return steps.map(step => {
    const statement =
      step.kind === StepKind.Temp
        ? t.variableDeclaration("var", [
            t.variableDeclarator(step.id, step.init),
          ])
        : t.expressionStatement(stepToExpression(step));
    statement.loc = loc;
    return statement;
  });
}

function materializeDeclaration(
  steps: Step[],
  original: t.VariableDeclaration,
): (t.VariableDeclaration | t.ExpressionStatement)[] {
  const { kind } = original;
  const out: (t.VariableDeclaration | t.ExpressionStatement)[] = [];
  let current: t.VariableDeclaration | null = null;

  const pushDeclarator = (declarator: t.VariableDeclarator) => {
    if (!current) {
      current = t.variableDeclaration(kind, []);
      out.push(current);
    }
    current.declarations.push(declarator);
  };

  for (const step of steps) {
    switch (step.kind) {
      case StepKind.Temp:
        pushDeclarator(t.variableDeclarator(step.id, step.init));
        break;
      case StepKind.Bind: {
        let declarator;
        if (step.inherits?.id === step.target) {
          // An untouched declarator: reuse it.
          declarator = step.inherits;
          declarator.init = step.init;
        } else {
          declarator = t.variableDeclarator(
            step.target as t.VariableDeclarator["id"],
            step.init,
          );
          if (step.inherits) t.inherits(declarator, step.inherits);
        }
        pushDeclarator(declarator);
        break;
      }
      case StepKind.Effect:
        current = null;
        out.push(t.expressionStatement(step.expression));
        break;
    }
  }

  for (const node of out) {
    // @ts-expect-error internal property
    node._blockHoist = original._blockHoist;
    // Propagate the original declaration node's location
    if (!node.loc) node.loc = original.loc;
  }

  return out;
}

/**
 * The `init` of a `for (;;)` statement can only hold a single node, so fold
 * side effects into the declarators. With `declarationOnly`, the result is
 * always a declaration, which completes empty.
 */
function foldForInit(
  nodes: (t.VariableDeclaration | t.ExpressionStatement)[],
  kind: t.VariableDeclaration["kind"],
  scope: Scope,
  declarationOnly = false,
): t.VariableDeclaration | t.Expression {
  if (nodes.length === 1 && !declarationOnly) {
    const node = nodes[0];
    return t.isExpressionStatement(node) ? node.expression : node;
  }
  const declarators: t.VariableDeclarator[] = [];
  let pending: t.Expression[] = [];
  /** Evaluate the pending expressions in the initializer of a temporary. */
  const declarePending = () => {
    declarators.push(
      t.variableDeclarator(
        scope.generateUidIdentifier("ref"),
        pending.length === 1 ? pending[0] : t.sequenceExpression(pending),
      ),
    );
  };
  for (const node of nodes) {
    if (t.isExpressionStatement(node)) {
      pending.push(node.expression);
      continue;
    }
    for (const declarator of node.declarations) {
      if (pending.length) {
        if (
          !declarator.init ||
          // `f = (effect, function () {})` would not name the function
          (t.isIdentifier(declarator.id) &&
            isAnonymousFunctionDefinition(declarator.init))
        ) {
          declarePending();
        } else {
          declarator.init = t.sequenceExpression([...pending, declarator.init]);
        }
        pending = [];
      }
      declarators.push(declarator);
    }
  }
  if (pending.length) {
    if (declarators.length === 0 && !declarationOnly) {
      // There are several nodes, which are all expressions
      return t.sequenceExpression(pending);
    }
    declarePending();
  }
  return t.variableDeclaration(kind, declarators);
}

function declarationNeedsLowering(
  node: t.VariableDeclaration,
  features: number,
): boolean {
  return node.declarations.some(declarator =>
    needsLowering(declarator.id, features),
  );
}

function transformVariableDeclaration(
  path: NodePath<t.VariableDeclaration>,
  file: PluginPass,
  options: ResolvedOptions,
) {
  const { node, parent, scope } = path;
  if (t.isForXStatement(parent, { left: node })) {
    transformForXHead(path, file, options);
    return;
  }
  if (node.declare || !declarationNeedsLowering(node, options.features)) {
    return;
  }
  const { declarations } = node;

  const lowering = new Lowering({
    scope,
    options,
    addHelper: name => file.addHelper(name),
    isAssignment: false,
  });

  const forget = collectScopeInfo(path);
  const removeUndeclared = options.pureGetters
    ? trackDeclaredBindings(node, scope)
    : null;
  declarations.forEach((declarator, i) =>
    lowering.lowerDeclarator(declarator, i === declarations.length - 1),
  );

  pushHoistedVars(scope, lowering.hoisted);

  const nodes = materializeDeclaration(lowering.steps, node);

  forget();
  let paths: NodePath[];
  if (nodes.length === 0) {
    // e.g. `var {} = {};`
    removeStatement(path);
    return;
  } else if (t.isForStatement(parent, { init: node })) {
    paths = path.replaceWith(foldForInit(nodes, node.kind, scope));
  } else if (
    nodes.some(node => t.isExpressionStatement(node)) &&
    isCompletionObservable(path)
  ) {
    // Expression statements would change the completion value, which a
    // declaration keeps: `42; var [] = x;`
    const declaration = foldForInit(nodes, node.kind, scope, true);
    declaration.loc = node.loc;
    // @ts-expect-error internal property
    declaration._blockHoist = node._blockHoist;
    paths = path.replaceWith(declaration);
  } else if (nodes.length === 1) {
    paths = path.replaceWith(nodes[0]);
  } else {
    paths = path.replaceWithMultiple(nodes);
  }
  registerReplacement(paths, scope);
  removeUndeclared?.(paths);
}

/**
 * Whether the parent of the expression uses its reference rather than its
 * value: `delete (a = b)` and `(a = b.c)()` are not `delete b` and `b.c()`.
 */
function isReferenceContext(path: NodePath): boolean {
  while (isTransparentExprWrapper(path.parent)) path = path.parentPath!;
  const { parent, key } = path;
  return t.isUnaryExpression(parent)
    ? parent.operator === "delete" || parent.operator === "typeof"
    : key === "callee" || key === "tag";
}

function transformAssignmentExpression(
  path: NodePath<t.AssignmentExpression>,
  file: PluginPass,
  options: ResolvedOptions,
) {
  const { node, scope, parentPath } = path;
  if (node.operator !== "=" || !t.isPattern(node.left)) return;
  if (!needsLowering(node.left, options.features)) return;
  const valueUsed = isValueUsed(path);
  const isArrowBody = parentPath.isArrowFunctionExpression();

  const lowering = new Lowering({
    scope,
    options,
    addHelper: name => file.addHelper(name),
    isAssignment: true,
    inlineTemps: !isArrowBody,
  });
  const forget = collectScopeInfo(path);
  const completion = lowering.lower(node.left, node.right, valueUsed);
  const { steps, hoisted } = lowering;

  forget();

  if (isArrowBody) {
    // () => [a, b] = c;   ->   () => { ...; return _ref; }
    const statements = buildAssignmentStatements(steps, node.loc);
    const returnStatement = t.returnStatement(completion);
    returnStatement.loc = node.loc;
    statements.push(returnStatement);
    const [bodyPath] = parentPath
      .get("body")
      .replaceWith(t.blockStatement(statements));
    pushHoistedVars(parentPath.scope, hoisted);
    registerReplacement(bodyPath.get("body"), parentPath.scope);
    // `path` is the body of the arrow, now the new block: the traversal
    // continues into it, and the other plugins visit it.
    return;
  }

  const expressions = steps.map(step => {
    if (step.kind !== StepKind.Temp) return stepToExpression(step);
    // Declared in `hoisted`
    return t.assignmentExpression("=", t.cloneNode(step.id), step.init);
  });
  if (completion) expressions.push(completion);
  pushHoistedVars(scope, hoisted);
  if (expressions.length === 0 && parentPath.isExpressionStatement()) {
    // e.g. `({} = {});`
    removeStatement(parentPath);
    return;
  }
  let expression =
    expressions.length === 0
      ? // e.g. `({} = {}, x)`: nothing is evaluated and the value is unused.
        t.buildUndefinedNode()
      : expressions.length === 1
        ? expressions[0]
        : t.sequenceExpression(expressions);
  const value = skipTransparentExprWrapperNodes(expression);
  if (
    (t.isIdentifier(value) ||
      t.isMemberExpression(value) ||
      t.isOptionalMemberExpression(value)) &&
    isReferenceContext(path)
  ) {
    expression = t.sequenceExpression([t.numericLiteral(0), expression]);
  }
  expression.loc = node.loc;
  registerReplacement(path.replaceWith(expression), scope);
}

/**
 * Lower the head of a for-in/of statement when the head is visited, so that
 * plugins transforming the whole loop (e.g. transform-for-of) run first.
 */
function transformForXHead(
  headPath: NodePath<t.VariableDeclaration | t.ObjectPattern | t.ArrayPattern>,
  _: PluginPass,
  options: ResolvedOptions,
) {
  const path = headPath.parentPath as NodePath<t.ForXStatement>;
  const { node, scope } = path;
  const { left } = node;
  const isDeclaration = t.isVariableDeclaration(left);
  const pattern = isDeclaration ? left.declarations[0].id : left;
  if (
    !(t.isObjectPattern(pattern) || t.isArrayPattern(pattern)) ||
    !needsLowering(pattern, options.features)
  ) {
    return;
  }

  // for (const { a } of b) body;
  // for ({ a } of b) body;
  // transform to:
  // for (const _ref of b) { const { a } = _ref; body; }
  // for (var _ref of b) { ({ a } = _ref); body; }
  const forget = collectForXHeadScopeInfo(path);
  const ref = scope.generateUidIdentifier("ref");
  // Only assigned by the loop head, before each iteration
  markTemporary(scope, ref.name);
  headPath.replaceWith(
    t.variableDeclaration(isDeclaration ? left.kind : "var", [
      t.variableDeclarator(ref),
    ]),
  );

  const statements: t.Statement[] = [];
  if (isDeclaration) {
    statements.push(
      t.variableDeclaration(left.kind, [
        t.variableDeclarator(pattern, t.cloneNode(ref)),
      ]),
    );
  } else {
    const assignment = t.assignmentExpression("=", pattern, t.cloneNode(ref));
    statements.push(
      // The completion value of the loop is the one of the last iteration
      // whose body did not complete empty: when the body (e.g. `;`, `var x;`,
      // `continue;`) keeps the value of the assignment, assign the pattern in
      // a declaration, which completes empty. `var _ref = ({ a } = _ref)`
      // keeps the value of `_ref`, only assigned by the loop head.
      isCompletionObservable(path) && keepsCompletionValue(node.body)
        ? t.variableDeclaration("var", [
            t.variableDeclarator(t.cloneNode(ref), assignment),
          ])
        : t.expressionStatement(assignment),
    );
  }
  const paths = unshiftForXStatementBody(path, statements);
  forget();
  registerReplacement([path.get("left")], scope);
  // The pattern will be handled by the VariableDeclaration or
  // AssignmentExpression visitor.
  registerReplacement(paths, path.get("body").scope);
}

/**
 * A lexical head creating closures is lowered when entering the loop, before
 * transform-block-scoping visits it: the closures capture the bindings of
 * each iteration, which it only looks for in the body.
 */
function transformForXStatement(
  path: NodePath<t.ForXStatement>,
  file: PluginPass,
  options: ResolvedOptions,
) {
  const { left } = path.node;
  if (
    t.isVariableDeclaration(left) &&
    left.kind !== "var" &&
    t.traverseFast(left, node =>
      t.isFunction(node) || t.isClass(node) ? t.traverseFast.stop : undefined,
    )
  ) {
    transformForXHead(
      path.get("left") as NodePath<t.VariableDeclaration>,
      file,
      options,
    );
  }
}

function transformForXHeadPattern(
  path: NodePath<t.ObjectPattern | t.ArrayPattern>,
  file: PluginPass,
  options: ResolvedOptions,
) {
  if (t.isForXStatement(path.parent, { left: path.node })) {
    transformForXHead(path, file, options);
  }
}

function transformCatchClause(
  path: NodePath<t.CatchClause>,
  _: PluginPass,
  options: ResolvedOptions,
) {
  const { node, scope } = path;
  const { param } = node;
  if (!param || !needsLowering(param, options.features)) return;

  // catch ({ a }) { body }
  // transforms to:
  // catch (_ref) { let { a } = _ref; body }
  const forget = collectScopeInfo(path.get("param") as NodePath);
  const ref = scope.generateUidIdentifier("ref");
  const declaration = t.variableDeclaration("let", [
    t.variableDeclarator(param, t.cloneNode(ref)),
  ]);
  // Inserted while the parameter is still the pattern, whose names it binds
  const paths = unshiftCatchClauseBody(path, [declaration]);
  node.param = ref;
  forget();
  scope.registerBinding("let", path);
  // The pattern will be handled by the VariableDeclaration visitor.
  registerReplacement(paths, scope);
}

function transformExportNamedDeclaration(
  path: NodePath<t.ExportNamedDeclaration>,
  _: PluginPass,
  options: ResolvedOptions,
) {
  const declaration = path.get("declaration");
  if (
    !declaration.isVariableDeclaration() ||
    !declarationNeedsLowering(declaration.node, options.features)
  ) {
    return;
  }

  // Split the declaration and export list into two declarations so that the variable
  // declaration can be split up later without needing to worry about not being a
  // top-level statement.
  path.splitExportDeclaration();
}

/**
 * Wraps a handler so that it only runs for the plugin instances using the
 * newest version of this package, with the merged options of all the
 * destructuring plugins, including the ones using an older copy.
 */
function guard<T extends t.Node>(
  handler: (
    path: NodePath<T>,
    state: PluginPass,
    options: ResolvedOptions,
  ) => void,
) {
  return (path: NodePath<T>, state: PluginPass) => {
    if (state.file.get(versionKey) === PACKAGE_JSON.version) {
      handler(path, state, getResolvedOptions(state.file));
    }
  };
}

export function buildDestructuringVisitor(): Visitor<PluginPass> {
  const visitor: Visitor<PluginPass> = {
    ExportNamedDeclaration: guard(transformExportNamedDeclaration),
    ForXStatement: guard(transformForXStatement),
    ObjectPattern: guard(transformForXHeadPattern),
    ArrayPattern: guard(transformForXHeadPattern),
    CatchClause: guard(transformCatchClause),
    AssignmentExpression: guard(transformAssignmentExpression),
    VariableDeclaration: guard(transformVariableDeclaration),
    Function: guard(transformFunctionParams),
    ObjectExpression: guard(transformObjectSpread),
    Loop: { exit: guard(finishObjectSpreadLoop) },
  };

  // Private names in patterns must be lowered to private member
  // expressions before the class features plugins transform the class,
  // which happens when visiting the Class node.
  return {
    ...visitor,
    Class: guard<t.Class>((path, state, options) => {
      if (!(options.features & FEATURES.privateDestructuring)) return;
      if (!hasPrivateClassElement(path.node.body)) return;
      path.traverse(visitor, state);
    }),
  };
}
