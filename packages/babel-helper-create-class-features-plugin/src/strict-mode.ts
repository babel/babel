import { template, types as t } from "@babel/core";
import type { Scope } from "@babel/core";

// Class bodies are always strict: the code moved out of a class that is in
// sloppy code must be kept strict.

// hasUseStrict and addUseStrict are duplicated in
// packages/babel-plugin-transform-classes/src/strict-mode.ts: keep them in sync.

function hasUseStrict(fn: t.Function): boolean {
  return (
    t.isBlockStatement(fn.body) &&
    fn.body.directives.some(d => d.value.value === "use strict")
  );
}

/**
 * Adds a "use strict" directive to a function. Returns false when the
 * function has non-simple parameters, which do not allow the directive.
 */
export function addUseStrict(fn: t.Function): boolean {
  if (hasUseStrict(fn)) return true;
  if (!fn.params.every(param => t.isIdentifier(param))) return false;
  if (!t.isBlockStatement(fn.body)) {
    fn.body = t.blockStatement([t.returnStatement(fn.body)]);
  }
  fn.body.directives.push(t.directive(t.directiveLiteral("use strict")));
  return true;
}

// Assigning to a declared variable does not depend on strict mode, unless it
// is the name of a function expression.
function assignsDeclaredVariables(target: t.Node, scope: Scope): boolean {
  switch (target.type) {
    case "VariableDeclaration":
      return true;
    case "Identifier": {
      const binding = scope.getBinding(target.name);
      return !!binding && binding.kind !== "local";
    }
    case "ArrayPattern":
      return target.elements.every(
        element => !element || assignsDeclaredVariables(element, scope),
      );
    case "ObjectPattern":
      return target.properties.every(property =>
        assignsDeclaredVariables(
          property.type === "RestElement" ? property.argument : property.value,
          scope,
        ),
      );
    case "AssignmentPattern":
      return assignsDeclaredVariables(target.left, scope);
    case "RestElement":
      return assignsDeclaredVariables(target.argument, scope);
    default:
      return false;
  }
}

/**
 * Returns whether a node could behave differently in sloppy code.
 */
export function dependsOnStrictMode(node: t.Node, scope: Scope): boolean {
  const { traverseFast } = t;
  return traverseFast(node, node => {
    switch (node.type) {
      case "ClassDeclaration":
      case "ClassExpression":
        return traverseFast.skip;
      case "FunctionDeclaration":
      case "FunctionExpression":
      case "ObjectMethod":
      case "ArrowFunctionExpression":
        if (hasUseStrict(node)) return traverseFast.skip;
        return node.type === "ArrowFunctionExpression"
          ? undefined
          : traverseFast.stop;
      case "AssignmentExpression":
      case "UpdateExpression":
      case "ForInStatement":
      case "ForOfStatement": {
        const target =
          node.type === "UpdateExpression" ? node.argument : node.left;
        return assignsDeclaredVariables(target, scope)
          ? undefined
          : traverseFast.stop;
      }
      case "UnaryExpression":
        return node.operator === "delete" ? traverseFast.stop : undefined;
      case "CallExpression":
        return t.isIdentifier(node.callee, { name: "eval" })
          ? traverseFast.stop
          : undefined;
    }
  });
}

// Whether the node has a yield or await expression of the enclosing function
function hasYieldOrAwait(node: t.Node): boolean {
  return t.traverseFast(node, node => {
    if (t.isFunction(node)) {
      // The computed key of a method belongs to the enclosing function
      return t.isMethod(node) && node.computed && hasYieldOrAwait(node.key)
        ? t.traverseFast.stop
        : t.traverseFast.skip;
    }
    if (t.isYieldExpression(node) || t.isAwaitExpression(node)) {
      return t.traverseFast.stop;
    }
  });
}

/**
 * Returns an expression that is evaluated like `node` in strict code.
 */
export function ensureStrictMode(
  node: t.Expression,
  scope: Scope,
): t.Expression {
  if (!dependsOnStrictMode(node, scope)) return node;

  // The directive can be added to a function, or to the callee of an IIFE.
  const fn =
    t.isCallExpression(node) && node.arguments.length === 0
      ? node.callee
      : node;
  if (
    (t.isFunctionExpression(fn) || t.isArrowFunctionExpression(fn)) &&
    addUseStrict(fn)
  ) {
    return node;
  }

  // An arrow function cannot yield or await for the enclosing function
  if (hasYieldOrAwait(node)) return node;

  return template.expression.ast`
    (() => {
      "use strict";
      return ${node};
    })()
  `;
}
