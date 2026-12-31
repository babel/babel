// Emulates a modules transform that does not support `import.sync()` yet.
module.exports = () => ({
  pre() {
    this.file.set("@babel/plugin-transform-modules-*", "commonjs");
  },
});
