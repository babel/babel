import { declare } from "@babel/helper-plugin-utils";
import type { types as t, Scope } from "@babel/core";
import { defineCommonJSHook } from "@babel/plugin-transform-modules-commonjs";

export default declare(api => {
  api.assertVersion(REQUIRED_VERSION("^7.23.0 || ^8.0.0"));
  // We need the explicit type annotation otherwise when using t.assert* ts
  // reports that 'Assertions require every name in the call target to be
  // declared with an explicit type annotation'
  const t: typeof api.types = api.types;
  const { template } = api;

  function allReferencesAreProps(scope: Scope, node: t.ImportDeclaration) {
    const specifier = node.specifiers[0];
    t.assertImportNamespaceSpecifier(specifier);

    const binding = scope.getOwnBinding(specifier.local.name);
    return !!binding?.referencePaths.every(path => {
      const { parent } = path;
      if (!t.isMemberExpression(parent, { object: path.node })) return false;
      // Accessing `then` does not evaluate a deferred namespace, so it needs
      // the proxy.
      const { property, computed } = parent;
      const name = computed
        ? t.isStringLiteral(property) && property.value
        : t.isIdentifier(property) && property.name;
      return !!name && name !== "then";
    });
  }

  return {
    name: "proposal-import-defer",

    manipulateOptions: (_, p) => p.plugins.push("deferredImportEvaluation"),

    pre() {
      const { file } = this;

      defineCommonJSHook(file, {
        name: PACKAGE_JSON.name,
        version: PACKAGE_JSON.version,
        getWrapperPayload(source, metadata, importNodes) {
          const isDeferred = (node: t.Node) =>
            t.isImportDeclaration(node, { phase: "defer" });
          if (!importNodes.some(isDeferred)) return null;
          // The module is also imported eagerly, so it can't be deferred. Don't
          // return null: the CommonJS transform throws if no hook handles an
          // `import defer`.
          if (!importNodes.every(isDeferred)) return "defer/eager";
          const needsProxy = importNodes.some(
            node => !allReferencesAreProps(file.scope, node),
          );
          return needsProxy ? "defer/proxy" : "defer/function";
        },
        buildRequireWrapper(name, init, payload, referenced) {
          if (payload === "defer/proxy") {
            if (!referenced) return false;
            return template.statement.ast`
              var ${name} = ${file.addHelper("importDeferProxy")}(
                () => ${init}
              )
            `;
          }
          if (payload === "defer/function") {
            if (!referenced) return false;
            return template.statement.ast`
              function ${name}(data) {
                ${name} = () => data;
                return data = ${init};
              }
            `;
          }
          return null;
        },
        wrapReference(ref, payload) {
          if (payload === "defer/function") return t.callExpression(ref, []);
          return null;
        },
        getDynamicImportWrapper(node) {
          if (node.phase !== "defer") return null;
          return ns => template.expression.ast`
            ${file.addHelper("importDeferProxy")}(() => ${ns})
          `;
        },
      });
    },

    visitor: {
      Program(path) {
        if (this.file.get("@babel/plugin-transform-modules-*") !== "commonjs") {
          throw new Error(
            `@babel/plugin-proposal-import-defer can only be used when` +
              ` transpiling modules to CommonJS.`,
          );
        }

        // Move all deferred imports to the end, so that in case of
        //   import defer * as a from "a"
        //   import "b"
        //   import "a"
        // we have the correct evaluation order
        //
        // This only affects the order: an eager import may be type-only and
        // removed later, so getWrapperPayload checks which imports are left.

        const eagerImports = new Set();

        for (const child of path.get("body")) {
          if (
            (child.isImportDeclaration() && child.node.phase == null) ||
            (child.isExportNamedDeclaration() && child.node.source !== null) ||
            child.isExportAllDeclaration()
          ) {
            const specifier = child.node.source!.value;
            if (!eagerImports.has(specifier)) {
              eagerImports.add(specifier);
            }
          }
        }

        const importsToPush = [];
        for (const child of path.get("body")) {
          if (child.isImportDeclaration({ phase: "defer" })) {
            const specifier = child.node.source.value;
            if (!eagerImports.has(specifier)) continue;

            importsToPush.push(child.node);
            child.remove();
          }
        }
        if (importsToPush.length) {
          path.pushContainer("body", importsToPush);
          // Re-collect references to moved imports
          path.scope.crawl();
        }
      },
    },
  };
});
