import { declare } from "@babel/helper-plugin-utils";
import { types as t, type PluginPass, type Scope } from "@babel/core";
import { skipTransparentExprWrapperNodes } from "@babel/helper-skip-transparent-expression-wrappers";

// Whether `node` is known to evaluate to a primitive, so that converting it to a
// property key has no side effects and cannot throw.
function isPrimitive(
  node: t.Expression,
  scope: Scope,
  state: PluginPass,
): boolean {
  if (t.isIdentifier(node)) {
    const binding = scope.getBinding(node.name);
    if (!binding?.constant || !binding.path.isVariableDeclarator()) {
      return false;
    }
    const { init } = binding.path.node;
    if (!init || t.isIdentifier(init)) return false;
    node = init;
    scope = binding.scope;
  }
  if (t.isCallExpression(node)) {
    const { callee } = node;
    const helperName = "classPrivateFieldLooseKey";
    if (t.isIdentifier(callee)) {
      // The keys of private elements compiled with the privateFieldsAsSymbols
      // assumption
      if (callee.name === "Symbol") return !scope.hasBinding("Symbol", true);
      if (!callee.name.includes(helperName)) return false;
    } else if (
      !t.isMemberExpression(callee) ||
      !t.isIdentifier(callee.property, { name: helperName })
    ) {
      return false;
    }
    // The keys of private elements compiled with the
    // privateFieldsAsProperties assumption. Once the helper is used,
    // addHelper returns the same reference again: an inline helper, a
    // runtime import or `babelHelpers.classPrivateFieldLooseKey`.
    return t.isNodesEquivalent(callee, state.addHelper(helperName));
  }
  return (
    (t.isLiteral(node) && !t.isRegExpLiteral(node)) ||
    t.isUpdateExpression(node) ||
    t.isUnaryExpression(node) ||
    (t.isBinaryExpression(node) && node.operator !== "|>")
  );
}

export default declare(api => {
  api.assertVersion(REQUIRED_VERSION("^7.0.0-0 || ^8.0.0"));

  return {
    name: "transform-logical-assignment-operators",
    manipulateOptions: undefined,
    visitor: {
      AssignmentExpression(path, state) {
        const { node, scope } = path;
        const { operator, right } = node;
        const operatorTrunc = operator.slice(0, -1);
        if (!t.LOGICAL_OPERATORS.includes(operatorTrunc)) {
          return;
        }

        // Look through wrappers such as `!` and `as`, so that the object and key
        // of a wrapped member expression are memoised and only evaluated once.
        const left = skipTransparentExprWrapperNodes(node.left) as t.Expression;

        const lhs = t.cloneNode(left) as t.Identifier | t.MemberExpression;
        if (t.isMemberExpression(left)) {
          const { object, property, computed } = left;
          const primitiveKey = computed && isPrimitive(property, scope, state);

          if (
            scope.path.isPattern() &&
            (!scope.isStatic(object) ||
              (computed && (!primitiveKey || !scope.isStatic(property))))
          ) {
            // We need to inject a temp var, but we are in function parameters
            // and thus cannot. Wrap the expression in an IIFE. It will be
            // eventually requeued and transformed.
            path.replaceWith(
              t.callExpression(t.arrowFunctionExpression([], node), []),
            );
            return;
          }

          const memo = scope.maybeGenerateMemoised(object);
          if (memo) {
            left.object = memo;
            (lhs as t.MemberExpression).object = t.assignmentExpression(
              "=",
              t.cloneNode(memo),
              // object must not be Super when `memo` is an identifier
              object as t.Expression,
            );
          }

          if (computed) {
            let key: t.Expression = property;
            let memo;
            if (primitiveKey) {
              memo = scope.maybeGenerateMemoised(property);
            } else {
              memo = scope.generateUidIdentifierBasedOnNode(property);
              scope.push({ id: t.cloneNode(memo) });
              key = t.callExpression(state.addHelper("toPropertyKey"), [
                t.cloneNode(property),
              ]);
              // `null[key]` throws before converting `key`: leave the key
              // unconverted, so that the member access throws first.
              if (!t.isSuper(left.object)) {
                key = t.conditionalExpression(
                  t.binaryExpression(
                    "==",
                    t.cloneNode(left.object),
                    t.nullLiteral(),
                  ),
                  property,
                  key,
                );
              }
            }
            if (memo) {
              left.property = memo;
              (lhs as t.MemberExpression).property = t.assignmentExpression(
                "=",
                t.cloneNode(memo),
                key,
              );
            }
          }
        }

        path.replaceWith(
          t.logicalExpression(
            // @ts-expect-error operatorTrunc has been tested by t.LOGICAL_OPERATORS
            operatorTrunc,
            lhs,
            t.assignmentExpression(
              "=",
              left as t.Identifier | t.MemberExpression,
              right,
            ),
          ),
        );
      },
    },
  };
});
