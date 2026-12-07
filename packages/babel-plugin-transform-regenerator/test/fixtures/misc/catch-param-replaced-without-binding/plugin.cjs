// Replaces the catch pattern with a new parameter, without registering it.
module.exports = function ({ types: t }) {
  return {
    visitor: {
      CatchClause({ node, scope }) {
        const pattern = node.param;
        if (!t.isObjectPattern(pattern)) return;
        const ref = scope.generateUidIdentifier("ref");
        node.param = ref;
        node.body.body.unshift(
          t.variableDeclaration(
            "let",
            pattern.properties.map(prop =>
              t.variableDeclarator(
                prop.value,
                t.memberExpression(t.cloneNode(ref), prop.key),
              ),
            ),
          ),
        );
      },
    },
  };
};
