// Adds the catch parameter like @babel/plugin-transform-optional-catch-binding
// < 8.1.5, which did not register it.
module.exports = function () {
  return {
    visitor: {
      CatchClause(path) {
        if (!path.node.param) {
          const uid = path.scope.generateUidIdentifier("unused");
          path.get("param").replaceWith(uid);
        }
      },
    },
  };
};
