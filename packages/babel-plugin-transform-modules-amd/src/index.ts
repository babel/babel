import { declare } from "@babel/helper-plugin-utils";
import {
  buildDynamicImport,
  isModule,
  rewriteModuleStatementsAndPrepareHeader,
  type RewriteModuleStatementsAndPrepareHeaderOptions,
  hasExports,
  isSideEffectImport,
  buildNamespaceInitStatements,
  ensureStatementsHoisted,
  wrapInterop,
  getModuleName,
} from "@babel/helper-module-transforms";
import { template, types as t } from "@babel/core";
import type { PluginOptions } from "@babel/helper-module-transforms";
import type { NodePath, PluginPass } from "@babel/core";

const buildWrapper = template.statement(`
  define(MODULE_NAME, AMD_ARGUMENTS, function(IMPORT_NAMES) {
  })
`);

const buildAnonymousWrapper = template.statement(`
  define(["require"], function(REQUIRE) {
  })
`);

function injectWrapper(
  path: NodePath<t.Program>,
  wrapper: t.ExpressionStatement,
) {
  const { body, directives } = path.node;
  path.node.directives = [];
  path.node.body = [];
  const amdFactoryCall = path
    .pushContainer("body", wrapper)[0]
    .get("expression") as NodePath<t.CallExpression>;
  const amdFactoryCallArgs = amdFactoryCall.get("arguments");
  const amdFactory = (
    amdFactoryCallArgs[
      amdFactoryCallArgs.length - 1
    ] as NodePath<t.FunctionExpression>
  ).get("body");
  amdFactory.pushContainer("directives", directives);
  amdFactory.pushContainer("body", body);
}

export interface Options extends PluginOptions {
  allowTopLevelThis?: boolean;
  importInterop?: RewriteModuleStatementsAndPrepareHeaderOptions["importInterop"];
  /** @deprecated Use the `constantReexports` and `enumerableModuleMeta` assumptions instead. */
  loose?: boolean;
  /** @deprecated Use the `importInterop` instead. */
  noInterop?: boolean;
  strict?: boolean;
  strictMode?: boolean;
}

function getStaticSpecifier(specifier: t.Expression): string | undefined {
  if (t.isStringLiteral(specifier)) return specifier.value;
  if (t.isTemplateLiteral(specifier) && specifier.quasis.length === 1) {
    return specifier.quasis[0].value.cooked ?? undefined;
  }
}

function shouldSkipInteropHelper(
  importInterop: RewriteModuleStatementsAndPrepareHeaderOptions["importInterop"],
  specifier: t.Expression,
  filename: string | undefined,
) {
  if (typeof importInterop === "function") {
    const source = getStaticSpecifier(specifier);
    // When the specifier is only known at runtime, we cannot ask the
    // `importInterop` function, so we conservatively keep the interop helper.
    if (source === undefined) return false;
    return importInterop(source, filename) === "none";
  }
  return importInterop === "none";
}

type State = {
  requireId?: t.Identifier;
  resolveId?: t.Identifier;
  rejectId?: t.Identifier;
  moduleId?: t.Identifier;
};

export default declare<State, Options>((api, options: Options) => {
  api.assertVersion(REQUIRED_VERSION("^7.0.0-0 || ^8.0.0"));

  if ("loose" in options) {
    console.warn(
      "@babel/plugin-transform-modules-amd: The 'loose' option has been deprecated, " +
        "use the `constantReexports` and `enumerableModuleMeta` assumptions instead (https://babeljs.io/assumptions).",
    );
  }

  const {
    allowTopLevelThis,
    strict,
    strictMode,
    importInterop = options.noInterop ? "none" : "babel",
  } = options;

  const constantReexports =
    api.assumption("constantReexports") ?? options.loose;
  const enumerableModuleMeta =
    api.assumption("enumerableModuleMeta") ?? options.loose;

  return {
    name: "transform-modules-amd",

    pre() {
      this.file.set("@babel/plugin-transform-modules-*", "amd");
    },

    visitor: api.traverse.explode({
      "CallExpression|ImportExpression"(
        this: State & PluginPass,
        path: NodePath<t.CallExpression | t.ImportExpression>,
        state: State,
      ) {
        if (!this.file.has("@babel/plugin-proposal-dynamic-import")) return;
        if (path.isCallExpression() && !path.get("callee").isImport()) return;
        // `import.source()`, `import.defer()` and `import.sync()` can't be
        // compiled to a regular dynamic import.
        if (
          path.isImportExpression() &&
          (path.node.phase != null || path.node.sync)
        ) {
          return;
        }

        let { requireId, resolveId, rejectId } = state;
        if (!requireId) {
          requireId = path.scope.generateUidIdentifier("require");
          state.requireId = requireId;
        }
        if (!resolveId || !rejectId) {
          resolveId = path.scope.generateUidIdentifier("resolve");
          rejectId = path.scope.generateUidIdentifier("reject");
          state.resolveId = resolveId;
          state.rejectId = rejectId;
        }

        path.replaceWith(
          buildDynamicImport(path.node, false, false, specifier => {
            let result: t.Node | null = t.identifier("imported");
            if (
              !shouldSkipInteropHelper(
                importInterop,
                specifier,
                this.file.opts.filename,
              )
            ) {
              result = wrapInterop(this.file.path, result, "namespace");
            }

            return template.expression.ast`
              new Promise((${t.cloneNode(resolveId)}, ${t.cloneNode(rejectId)}) =>
                ${t.cloneNode(requireId)}(
                  [${specifier}],
                  imported => ${t.cloneNode(resolveId)}(${result}),
                  ${t.cloneNode(rejectId)}
                )
              )
            `;
          }),
        );
      },
      MemberExpression(path, state: State) {
        if (!this.file.has("@babel/plugin-transform-import-meta")) return;

        if (
          path.get("object").isMetaProperty() &&
          t.isIdentifier(path.node.property)
        ) {
          if (path.node.property.name === "url") {
            state.moduleId ??= path.scope.generateUidIdentifier("module");
            path.replaceWith(
              t.memberExpression(state.moduleId, t.identifier("uri")),
            );
          } else if (path.node.property.name === "resolve") {
            state.requireId ??= path.scope.generateUidIdentifier("require");
            path.replaceWith(
              t.memberExpression(state.requireId, t.identifier("toUrl")),
            );
          }
        }
      },
      Program: {
        exit(path, { requireId, moduleId }) {
          if (!isModule(path)) {
            if (requireId) {
              injectWrapper(
                path,
                buildAnonymousWrapper({
                  REQUIRE: t.cloneNode(requireId),
                }) as t.ExpressionStatement,
              );
            }
            return;
          }

          const amdArgs = [];
          const importNames = [];
          if (requireId) {
            amdArgs.push(t.stringLiteral("require"));
            importNames.push(t.cloneNode(requireId));
          }

          let moduleName = getModuleName(this.file.opts, options);
          // @ts-expect-error todo(flow->ts): do not reuse variables
          if (moduleName) moduleName = t.stringLiteral(moduleName);

          const { meta, headers } = rewriteModuleStatementsAndPrepareHeader(
            path,
            {
              enumerableModuleMeta,
              constantReexports,
              strict,
              strictMode,
              allowTopLevelThis,
              importInterop,
              filename: this.file.opts.filename,
            },
          );

          if (hasExports(meta)) {
            amdArgs.push(t.stringLiteral("exports"));

            importNames.push(t.identifier(meta.exportName));
          }

          if (moduleId) {
            amdArgs.push(t.stringLiteral("module"));
            importNames.push(t.cloneNode(moduleId));
          }

          for (const [source, metadata] of meta.source) {
            amdArgs.push(t.stringLiteral(source));
            importNames.push(t.identifier(metadata.name));

            if (!isSideEffectImport(metadata)) {
              const interop = wrapInterop(
                path,
                t.identifier(metadata.name),
                metadata.interop,
              );
              if (interop) {
                const header = t.expressionStatement(
                  t.assignmentExpression(
                    "=",
                    t.identifier(metadata.name),
                    interop,
                  ),
                );
                header.loc = metadata.loc;
                headers.push(header);
              }
            }

            headers.push(
              ...buildNamespaceInitStatements(
                meta,
                metadata,
                constantReexports,
              ),
            );
          }

          ensureStatementsHoisted(headers);
          path.unshiftContainer("body", headers);

          injectWrapper(
            path,
            buildWrapper({
              MODULE_NAME: moduleName,

              AMD_ARGUMENTS: t.arrayExpression(amdArgs),
              IMPORT_NAMES: importNames,
            }) as t.ExpressionStatement,
          );
        },
      },
    }),
  };
});
