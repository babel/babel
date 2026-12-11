module.exports = function() {
  return {
    visitor: {
      Identifier(path) {
        if (path.node.name === "HELPER_TO_PROPERTY_KEY") {
          const helper = this.addHelper("toPropertyKey");
          path.replaceWith(helper);
        }
      },
    },
  };
};
