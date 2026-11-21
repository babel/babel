import { declare } from "@babel/helper-plugin-utils";

const MODULES_NOT_FOUND = `\
@babel/plugin-proposal-import-sync depends on a modules transform plugin
that supports \`import.sync()\`. Supported plugins are:
 - @babel/plugin-transform-modules-commonjs
 - @babel/plugin-transform-modules-amd
 - @babel/plugin-transform-modules-umd
 - @babel/plugin-transform-modules-systemjs
Make sure that one of them is enabled and up to date.

If you don't want Babel to compile your imports and exports, remove this
plugin and enable the "importSync" parser plugin (parserOpts.plugins) to
leave \`import.sync()\` as-is.`;

const MODULES_OUTDATED = `\
@babel/plugin-proposal-import-sync requires a newer version of the modules
transform plugin, which compiles \`import.sync()\` instead of treating it as
\`import()\`. Please update it.`;

export default declare(api => {
  api.assertVersion(REQUIRED_VERSION("^8.1.0"));
  const { types: t } = api;

  return {
    name: "proposal-import-sync",

    manipulateOptions: (_, parser) => parser.plugins.push("importSync"),

    pre() {
      // The modules transforms check this flag, like they do for
      // @babel/plugin-transform-dynamic-import.
      this.file.set("@babel/plugin-proposal-import-sync", PACKAGE_JSON.version);
    },

    visitor: {
      Program(path) {
        // Old modules transforms compile `import.sync()` like `import()` (or
        // throw because dynamic import is not enabled), before the exit
        // visitor below can see it.
        if (
          this.file.get("@babel/plugin-transform-modules-*") == null ||
          this.file.has("@babel/plugin-transform-modules-*/import-sync")
        ) {
          return;
        }
        t.traverseFast(path.node, node => {
          if (t.isImportExpression(node) && node.sync) {
            throw this.file.buildCodeFrameError(node, MODULES_OUTDATED);
          }
        });
      },
      ImportExpression: {
        // The modules transforms replace `import.sync()` when entering it,
        // so the exit visitor only runs when none of them handled it.
        exit(path) {
          if (path.node.sync) {
            throw path.buildCodeFrameError(MODULES_NOT_FOUND);
          }
        },
      },
    },
  };
});
