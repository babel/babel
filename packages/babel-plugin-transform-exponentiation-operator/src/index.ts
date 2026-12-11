import { declare } from "@babel/helper-plugin-utils";
import type { types as t, Scope } from "@babel/core";
import { skipTransparentExprWrapperNodes } from "@babel/helper-skip-transparent-expression-wrappers";

export default declare(api => {
  api.assertVersion(REQUIRED_VERSION("^7.0.0-0 || ^8.0.0"));

  const { types: t, template } = api;

  function build(left: t.Expression, right: t.Expression) {
    return t.callExpression(
      t.memberExpression(t.identifier("Math"), t.identifier("pow")),
      [left, right],
    );
  }

  function maybeMemoize<T extends t.Expression | t.Super>(
    node: T,
    scope: Scope,
  ) {
    if (scope.isStatic(node)) {
      return { assign: node, ref: t.cloneNode(node) };
    }

    // This is not t.Super, because otherwise the .isStatic check above
    // would have returned true.
    return memoize(node as t.Expression, scope);
  }

  function memoize(node: t.Expression, scope: Scope, value = node) {
    if (scope.path.isPattern()) {
      // We cannot inject a temp var in function arguments.
      return null;
    }

    const id = scope.generateUidIdentifierBasedOnNode(node);
    scope.push({ id });
    return {
      assign: t.assignmentExpression("=", t.cloneNode(id), value),
      ref: t.cloneNode(id),
    };
  }

  function isPrimitive(node: t.Expression, scope: Scope): boolean {
    if (t.isIdentifier(node)) {
      const binding = scope.getBinding(node.name);
      if (!binding?.constant || !binding.path.isVariableDeclarator()) {
        return false;
      }
      const { init } = binding.path.node;
      if (!init || t.isIdentifier(init)) return false;
      node = init;
    }
    return (
      (t.isLiteral(node) && !t.isRegExpLiteral(node)) ||
      t.isUpdateExpression(node) ||
      t.isUnaryExpression(node) ||
      (t.isBinaryExpression(node) && node.operator !== "|>")
    );
  }

  return {
    name: "transform-exponentiation-operator",

    visitor: {
      AssignmentExpression(path, state) {
        const { node, scope } = path;
        if (node.operator !== "**=") return;

        // Look through wrappers such as `!` and `as`, so that the object and key
        // of a wrapped member expression are memoised and only evaluated once.
        const left = skipTransparentExprWrapperNodes(node.left) as t.Expression;

        if (t.isMemberExpression(left)) {
          const { property, computed } = left;

          const object = maybeMemoize(left.object, scope);
          let prop;
          if (!computed) {
            prop = { assign: property, ref: t.cloneNode(property) };
          } else if (isPrimitive(property, scope)) {
            prop = maybeMemoize(property, scope);
          } else {
            let key: t.Expression = t.callExpression(
              state.addHelper("toPropertyKey"),
              [t.cloneNode(property)],
            );
            // `null[key]` throws before converting `key`: leave the key
            // unconverted, so that the member access throws first.
            if (object && !t.isSuper(object.ref)) {
              key = t.conditionalExpression(
                t.binaryExpression(
                  "==",
                  t.cloneNode(object.ref),
                  t.nullLiteral(),
                ),
                property,
                key,
              );
            }
            prop = memoize(property, scope, key);
          }

          if (!object || !prop) {
            // We need to inject a temp var, but we are in function parameters
            // and thus cannot. Wrap the expression in an IIFE. It will be
            // eventually requeued and transformed.
            path.replaceWith(template.expression.ast`(() => ${path.node})()`);
            return;
          }

          path.replaceWith(
            t.assignmentExpression(
              "=",
              t.memberExpression(object.assign, prop.assign, computed),
              build(
                t.memberExpression(object.ref, prop.ref, computed),
                node.right,
              ),
            ),
          );
        } else {
          path.replaceWith(
            t.assignmentExpression(
              "=",
              left as t.Identifier,
              build(t.cloneNode(left) as t.Identifier, node.right),
            ),
          );
        }
      },

      BinaryExpression(path) {
        const { node } = path;
        if (node.operator === "**") {
          path.replaceWith(build(node.left, node.right));
        }
      },
    },
  };
});
