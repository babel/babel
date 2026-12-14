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
import type NodePath from "../index.ts";

// Same as `walkUpTransparentExprWrappers` from
// `@babel/helper-skip-transparent-expression-wrappers`, which depends on this
// package. Parentheses and type assertions don't change how an expression is
// used: in `(super.x as any)()`, `super.x` is called.
export function walkUpTransparentExprWrappers(
  path: NodePath<t.Node | null>,
): NodePath {
  while (
    path.key === "expression" &&
    (isParenthesizedExpression(path.parent) ||
      isTSAsExpression(path.parent) ||
      isTSInstantiationExpression(path.parent) ||
      isTSNonNullExpression(path.parent) ||
      isTSSatisfiesExpression(path.parent) ||
      isTSTypeAssertion(path.parent) ||
      isTypeCastExpression(path.parent))
  ) {
    path = path.parentPath!;
  }
  return path as NodePath;
}
