import type { NodePath } from "@babel/core";
import { walkUpTransparentExprWrappers } from "@babel/helper-skip-transparent-expression-wrappers";

export function isReference(path: NodePath) {
  const { node, parentPath } = walkUpTransparentExprWrappers(path);
  return (
    path.isReferenced() || parentPath.isAssignmentExpression({ left: node })
  );
}
