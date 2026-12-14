module.exports = function () {
  return {
    name: "set-block-hoist",
    visitor: {
      Program(path) {
        for (const statement of path.get("body")) {
          if (statement.isExpressionStatement()) {
            statement.node._blockHoist = 2;
          }
        }
      },
    },
  };
};
