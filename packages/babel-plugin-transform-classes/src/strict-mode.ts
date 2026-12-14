import { types as t } from "@babel/core";
import type { NodePath } from "@babel/core";

function hasUseStrict(fn: t.Function): boolean {
  return (
    t.isBlockStatement(fn.body) &&
    fn.body.directives.some(d => d.value.value === "use strict")
  );
}

function referencesNames(node: t.Node, names: Set<string>): boolean {
  return t.traverseFast(node, node =>
    t.isIdentifier(node) && names.has(node.name)
      ? t.traverseFast.stop
      : undefined,
  );
}

/**
 * In sloppy code, @babel/helper-create-class-features-plugin moves a class and
 * the code moved out of it into a strict function:
 *
 *   let C = (() => { "use strict"; ...; class C {} ...; return C; })();
 *
 * The compiled class is then inlined in that function, instead of being
 * wrapped in another one:
 *
 *   let C = (() => { "use strict"; ...; function C() {} createClass(C, []); ...; return C; })();
 *
 * Returns whether `path`, the compiled class, was inlined.
 */
export function inlineIntoStrictFunction(
  path: NodePath<t.CallExpression>,
): boolean {
  const closure = path.node.callee;
  if (
    !t.isArrowFunctionExpression(closure) ||
    !t.isBlockStatement(closure.body) ||
    closure.body.directives.length > 0
  ) {
    return false;
  }

  const declarator = path.parentPath;
  if (!declarator.isVariableDeclarator()) return false;
  const { id } = declarator.node;
  const declaration = declarator.parentPath;
  const block = declaration.parentPath;
  const fn = block.parentPath;
  if (
    !t.isIdentifier(id) ||
    // A function declaration replaces only `var` and `let`: a `const` binding
    // is immutable, which a direct eval can observe, and `using` disposes of
    // its value
    (declaration.node.kind !== "var" && declaration.node.kind !== "let") ||
    declaration.node.declarations.length !== 1 ||
    !block.isBlockStatement() ||
    !(fn?.isArrowFunctionExpression() || fn?.isFunctionExpression()) ||
    !hasUseStrict(fn.node) ||
    !fn.parentPath.isCallExpression({ callee: fn.node }) ||
    fn.parentPath.node.arguments.length > 0
  ) {
    return false;
  }
  const last = block.node.body[block.node.body.length - 1];
  if (
    !t.isReturnStatement(last) ||
    !t.isIdentifier(last.argument, { name: id.name })
  ) {
    return false;
  }
  // The compiled class must be a function declaration with the same name
  const [construct] = closure.body.body;
  if (!t.isFunctionDeclaration(construct) || construct.id?.name !== id.name) {
    return false;
  }
  // The class binding is immutable inside the class
  const binding = fn.scope.getOwnBinding(id.name);
  if (!binding || binding.constantViolations.length > 0) return false;
  // A function declaration is hoisted: the class must not be read before its
  // definition, e.g. in its heritage or computed keys, or through functions
  // declared in the same function or a direct eval
  const names = new Set([id.name, "eval"]);
  for (const statement of block.node.body) {
    if (t.isFunctionDeclaration(statement)) names.add(statement.id!.name);
  }
  if (
    [
      ...block.node.body.slice(0, declaration.key as number),
      ...path.node.arguments,
    ].some(node => referencesNames(node, names))
  ) {
    return false;
  }

  // The parameters of the compiled class are identifiers
  const statements: t.Statement[] = closure.params.map((param, i) =>
    t.variableDeclaration("var", [
      t.variableDeclarator(
        param as t.Identifier,
        path.node.arguments[i] as t.Expression,
      ),
    ]),
  );
  const body = closure.body.body;
  const { argument } = body.pop() as t.ReturnStatement;
  statements.push(...body);
  if (!t.isIdentifier(argument, { name: id.name })) {
    statements.push(t.expressionStatement(argument!));
  }

  fn.scope.removeOwnBinding(id.name);
  for (const statement of declaration.replaceWithMultiple(statements)) {
    if (statement.isDeclaration()) fn.scope.registerDeclaration(statement);
  }
  return true;
}
