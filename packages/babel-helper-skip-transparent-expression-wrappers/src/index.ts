import {
  isParenthesizedExpression,
  isTSAsExpression,
  isTSInstantiationExpression,
  isTSNonNullExpression,
  isTSSatisfiesExpression,
  isTSTypeAssertion,
  isTypeCastExpression,
} from "@babel/types";

import type * as t from "@babel/types";
import type { NodePath } from "@babel/traverse";

export type TransparentExprWrapper =
  | t.TSAsExpression
  | t.TSInstantiationExpression
  | t.TSSatisfiesExpression
  | t.TSTypeAssertion
  | t.TSNonNullExpression
  | t.TypeCastExpression
  | t.ParenthesizedExpression;

// A transparent expression wrapper is an AST node that most plugins will wish
// to skip, as its presence does not affect the behaviour of the code. This
// includes expressions used for types, and extra parenthesis. For example, in
// (a as any)(), this helper can be used to skip the TSAsExpression when
// determining the callee.
export function isTransparentExprWrapper(
  node: t.Node,
): node is TransparentExprWrapper {
  return (
    isTSAsExpression(node) ||
    isTSInstantiationExpression(node) ||
    isTSSatisfiesExpression(node) ||
    isTSTypeAssertion(node) ||
    isTSNonNullExpression(node) ||
    isTypeCastExpression(node) ||
    isParenthesizedExpression(node)
  );
}

export function skipTransparentExprWrappers(
  path: NodePath<t.Expression>,
): NodePath<t.Expression> {
  while (isTransparentExprWrapper(path.node)) {
    path = (path as NodePath<TransparentExprWrapper>).get("expression");
  }
  return path;
}

export function skipTransparentExprWrapperNodes<T extends t.Node>(
  node: T,
): T extends t.Expression ? t.Expression : T;
export function skipTransparentExprWrapperNodes(
  node: t.Expression | t.Super,
): t.Expression | t.Super {
  while (isTransparentExprWrapper(node)) {
    node = node.expression;
  }
  return node;
}

/**
 * Return the outermost transparent expression wrapper around `path`, or
 * `path` itself when it is not wrapped. The parent of the result shows how
 * the expression is used: in `(a.b as any)()`, it is the call of `a.b`.
 */
export function walkUpTransparentExprWrappers(path: NodePath): NodePath {
  while (path.key === "expression" && isTransparentExprWrapper(path.parent)) {
    path = path.parentPath!;
  }
  return path;
}
