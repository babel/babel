import { declare } from "@babel/helper-plugin-utils";
import { template, types as t } from "@babel/core";
import type { PluginPass, NodePath, Scope } from "@babel/core";
import {
  buildDynamicImport,
  getModuleName,
  rewriteThis,
} from "@babel/helper-module-transforms";
import type { PluginOptions } from "@babel/helper-module-transforms";
import { isIdentifierName } from "@babel/helper-validator-identifier";

const buildTemplate = template.statement(`
  SYSTEM_REGISTER(MODULE_NAME, SOURCES, function (EXPORT_IDENTIFIER, CONTEXT_IDENTIFIER) {
    "use strict";
    BEFORE_BODY;
    return {
      setters: SETTERS,
      execute: EXECUTE,
    };
  });
`);

const buildExportAll = template.statement(`
  for (var KEY in TARGET) {
    SKIP_EXPLICIT;
    if (KEY !== "default" && KEY !== "__esModule") EXPORT_OBJ[KEY] = TARGET[KEY];
  }
`);

// Commit the whole delta before calling an importer: a setter can reenter synchronously.
// Use SameValue without depending on the target environment's Object.is.
const buildPublishChanges = template.statements(`
  var PREVIOUS = { __proto__: null };
  function PUBLISH(packet) {
    var changed = false;
    for (var name in packet) {
      var value = packet[name], old = PREVIOUS[name];
      if (name in PREVIOUS && (old === value
        ? old !== 0 || 1 / old === 1 / value
        : old !== old && value !== value)) {
        delete packet[name];
      } else {
        PREVIOUS[name] = value;
        changed = true;
      }
    }
    if (changed) EXPORT(packet);
  }
`);

const MISSING_PLUGIN_ERROR = `\
ERROR: Dynamic import() transformation must be enabled using the
       @babel/plugin-transform-dynamic-import plugin. Babel 8
       no longer transforms import() without using that plugin.
`;

//todo: use getExportSpecifierName in `helper-module-transforms` when this library is refactored to NodePath usage.

export function getExportSpecifierName(
  node: t.Node,
  stringSpecifiers: Set<string>,
): string {
  if (node.type === "Identifier") {
    return node.name;
  } else if (node.type === "StringLiteral") {
    const stringValue = node.value;
    // add specifier value to `stringSpecifiers` only when it can not be converted to an identifier name
    // i.e In `import { "foo" as bar }`
    // we do not consider `"foo"` to be a `stringSpecifier` because we can treat it as
    // `import { foo as bar }`
    // This helps minimize the size of `stringSpecifiers` and reduce overhead of checking valid identifier names
    // when building transpiled code from metadata
    if (!isIdentifierName(stringValue)) {
      stringSpecifiers.add(stringValue);
    }
    return stringValue;
  } else {
    throw new Error(
      `Expected export specifier to be either Identifier or StringLiteral, got ${node.type}`,
    );
  }
}

type PluginState = {
  contextIdent: string;
  // List of names that should only be printed as string literals.
  // i.e. `import { "any unicode" as foo } from "some-module"`
  // `stringSpecifiers` is Set(1) ["any unicode"]
  // In most cases `stringSpecifiers` is an empty Set
  stringSpecifiers: Set<string>;
};

type ModuleMetadata = {
  key: string;
  imports: any[];
  exports: any[];
};

const protoKey = "__proto__";

function constructExportCall(
  path: NodePath<t.Program>,
  exportIdent: t.Identifier,
  exportNames: string[],
  exportValues: t.Expression[],
  exportStarTarget: t.Identifier | null,
  stringSpecifiers: Set<string>,
  explicitNames?: t.Identifier,
  live?: { target: string; keys: Map<string, string> },
) {
  const statements = [];
  if (!exportStarTarget && !live) {
    if (exportNames.length === 1) {
      statements.push(
        t.expressionStatement(
          t.callExpression(exportIdent, [
            t.stringLiteral(exportNames[0]),
            exportValues[0],
          ]),
        ),
      );
    } else {
      const objectProperties = [];
      for (let i = 0; i < exportNames.length; i++) {
        const exportName = exportNames[i];
        const computed = exportName === protoKey;
        const exportNameNode =
          stringSpecifiers.has(exportName) || computed
            ? t.stringLiteral(exportName)
            : t.identifier(exportName);
        const exportValue = exportValues[i];
        objectProperties.push(
          t.objectProperty(exportNameNode, exportValue, computed),
        );
      }
      statements.push(
        t.expressionStatement(
          t.callExpression(exportIdent, [t.objectExpression(objectProperties)]),
        ),
      );
    }
  } else {
    const exportObj = path.scope.generateUid("exportObj");

    statements.push(
      t.variableDeclaration("var", [
        t.variableDeclarator(
          t.identifier(exportObj),
          t.objectExpression([
            t.objectProperty(t.identifier(protoKey), t.nullLiteral()),
          ]),
        ),
      ]),
    );

    if (exportStarTarget) {
      const key = path.scope.generateUidIdentifier("key");
      statements.push(
        buildExportAll({
          KEY: key,
          SKIP_EXPLICIT: explicitNames
            ? t.ifStatement(
                t.binaryExpression(
                  "in",
                  t.cloneNode(key),
                  t.cloneNode(explicitNames),
                ),
                t.continueStatement(),
              )
            : null,
          EXPORT_OBJ: t.identifier(exportObj),
          TARGET: exportStarTarget,
        }),
      );
    }

    function assign(i: number) {
      const name = exportNames[i];
      const computed = stringSpecifiers.has(name);
      const key = computed ? t.stringLiteral(name) : t.identifier(name);
      return t.expressionStatement(
        t.assignmentExpression(
          "=",
          t.memberExpression(t.identifier(exportObj), key, computed),
          exportValues[i],
        ),
      );
    }

    for (let i = 0; i < exportNames.length;) {
      const key = live?.keys.get(exportNames[i]);
      const first = assign(i++);
      if (!live || key === undefined) {
        statements.push(first);
        continue;
      }
      // Adjacent aliases share an existence check without reordering reads from the dependency.
      const aliases = [first];
      while (i < exportNames.length && live.keys.get(exportNames[i]) === key) {
        aliases.push(assign(i++));
      }
      statements.push(
        t.ifStatement(
          template.expression("({}).hasOwnProperty.call(TARGET, KEY)")({
            TARGET: live.target,
            KEY: t.stringLiteral(key),
          }),
          t.blockStatement(aliases),
        ),
      );
    }

    statements.push(
      t.expressionStatement(
        t.callExpression(exportIdent, [t.identifier(exportObj)]),
      ),
    );
  }
  return statements;
}

export interface Options extends PluginOptions {
  allowTopLevelThis?: boolean;
  systemGlobal?: string;
}

type ReassignmentVisitorState = {
  scope: Scope;
  exports: any;
  buildCall: (name: string, value: t.Expression) => t.ExpressionStatement;
};

export default declare<PluginState, Options>((api, options: Options) => {
  api.assertVersion(REQUIRED_VERSION("^7.0.0-0 || ^8.0.0"));

  const { systemGlobal = "System", allowTopLevelThis = false } = options;
  const reassignmentVisited = new WeakSet();

  return {
    name: "transform-modules-systemjs",

    pre() {
      this.file.set("@babel/plugin-transform-modules-*", "systemjs");
    },

    visitor: api.traverse.explode({
      "CallExpression|ImportExpression"(
        this: PluginPass & PluginState,
        path: NodePath<t.CallExpression | t.ImportExpression>,
        state: PluginState,
      ) {
        if (path.isCallExpression() && !t.isImport(path.node.callee)) return;
        // `import.source()`, `import.defer()` and `import.sync()` can't be
        // compiled to a regular dynamic import.
        if (
          path.isImportExpression() &&
          (path.node.phase != null || path.node.sync)
        ) {
          return;
        }
        if (path.isCallExpression()) {
          if (!this.file.has("@babel/plugin-proposal-dynamic-import")) {
            throw new Error(MISSING_PLUGIN_ERROR);
          }
        } else {
          // when createImportExpressions is true, we require the dynamic import transform
          if (!this.file.has("@babel/plugin-proposal-dynamic-import")) {
            throw new Error(MISSING_PLUGIN_ERROR);
          }
        }
        path.replaceWith(
          buildDynamicImport(path.node, false, true, specifier =>
            t.callExpression(
              t.memberExpression(
                t.identifier(state.contextIdent),
                t.identifier("import"),
              ),
              [specifier],
            ),
          ),
        );
      },

      MetaProperty(path, state) {
        if (
          path.node.meta.name === "import" &&
          path.node.property.name === "meta"
        ) {
          path.replaceWith(
            t.memberExpression(
              t.identifier(state.contextIdent),
              t.identifier("meta"),
            ),
          );
        }
      },

      ReferencedIdentifier(path, state) {
        if (
          path.node.name === "__moduleName" &&
          !path.scope.hasBinding("__moduleName")
        ) {
          path.replaceWith(
            t.memberExpression(
              t.identifier(state.contextIdent),
              t.identifier("id"),
            ),
          );
        }
      },

      Program: {
        enter(path, state) {
          state.contextIdent = path.scope.generateUid("context");
          state.stringSpecifiers = new Set();
          if (!allowTopLevelThis) {
            rewriteThis(path);
          }
        },
        exit(path, state) {
          const scope = path.scope;
          const exportIdent = scope.generateUid("export");
          const { contextIdent, stringSpecifiers } = state;

          const exportMap: Record<string, string[]> = Object.create(null);
          const modules: ModuleMetadata[] = [];
          const importedValues = new Set<string>();
          const explicitExports = new Set<string>();
          let hasStar = false;

          const beforeBody = [];
          const setters: t.Expression[] = [];
          const sources: t.StringLiteral[] = [];
          const variableIds: t.Identifier[] = [];
          const removedPaths = [];

          function addExportName(key: string, val: string) {
            exportMap[key] = exportMap[key] || [];
            exportMap[key].push(val);
            explicitExports.add(val);
          }

          function pushModule(
            source: string,
            key: "imports" | "exports",
            specifiers: t.ModuleSpecifier[] | t.ExportAllDeclaration,
          ) {
            let module: ModuleMetadata | undefined;
            modules.forEach(function (m) {
              if (m.key === source) {
                module = m;
              }
            });
            if (!module) {
              modules.push(
                (module = { key: source, imports: [], exports: [] }),
              );
            }
            module[key] = module[key].concat(specifiers);
          }

          function buildExportCall(name: string, val: t.Expression) {
            return t.expressionStatement(
              t.callExpression(t.identifier(exportIdent), [
                t.stringLiteral(name),
                val,
              ]),
            );
          }

          const exportNames = [];
          const exportValues: t.Expression[] = [];

          const body = path.get("body");

          for (const path of body) {
            if (path.isFunctionDeclaration()) {
              beforeBody.push(path.node);
              removedPaths.push(path);
            } else if (path.isClassDeclaration()) {
              variableIds.push(t.cloneNode(path.node.id!));
              path.replaceWith(
                t.expressionStatement(
                  t.assignmentExpression(
                    "=",
                    t.cloneNode(path.node.id!),
                    t.toExpression(path.node),
                  ),
                ),
              );
            } else if (path.isVariableDeclaration()) {
              const { kind } = path.node;
              if (kind === "using" || kind === "await using") {
                // Hoisting the declaration as a variable would silently skip
                // the disposal of the resource.
                throw path.buildCodeFrameError(
                  `Top-level \`${kind}\` declarations are not supported by the SystemJS modules transform. ` +
                    "Please add @babel/plugin-transform-explicit-resource-management to your Babel config.",
                );
              } else if (kind !== "var" && kind !== "let" && kind !== "const") {
                throw path.buildCodeFrameError(
                  `Top-level \`${kind}\` declarations are not supported by the SystemJS modules transform.`,
                );
              }
              // Convert top-level variable declarations to "var",
              // because they must be hoisted
              path.node.kind = "var";
            } else if (path.isImportDeclaration()) {
              if (path.node.phase != null) {
                // The import would be loaded and evaluated as a regular one.
                throw path.buildCodeFrameError(
                  `Transforming \`import ${path.node.phase} ... from '...'\` is not supported yet.`,
                );
              }
              for (const specifier of path.node.specifiers) {
                if (!t.isImportNamespaceSpecifier(specifier)) {
                  importedValues.add(specifier.local.name);
                } else if (specifier.exportsFilter) {
                  throw path.buildCodeFrameError(
                    "Transforming `import { x, y } as ns from '...'` is not supported yet.",
                  );
                }
              }
              const source = path.node.source.value;
              pushModule(source, "imports", path.node.specifiers);
              for (const name of Object.keys(path.getBindingIdentifiers())) {
                scope.removeBinding(name);
                variableIds.push(t.identifier(name));
              }
              path.remove();
            } else if (path.isExportAllDeclaration()) {
              hasStar = true;
              pushModule(path.node.source.value, "exports", path.node);
              path.remove();
            } else if (path.isExportDefaultDeclaration()) {
              const declar = path.node.declaration;
              if (t.isClassDeclaration(declar)) {
                const id = declar.id;
                if (id) {
                  exportNames.push("default");
                  exportValues.push(t.buildUndefinedNode());
                  variableIds.push(t.cloneNode(id));
                  addExportName(id.name, "default");
                  path.replaceWith(
                    t.expressionStatement(
                      t.assignmentExpression(
                        "=",
                        t.cloneNode(id),
                        t.toExpression(declar),
                      ),
                    ),
                  );
                } else {
                  exportNames.push("default");
                  exportValues.push(t.toExpression(declar));
                  removedPaths.push(path);
                }
              } else if (t.isFunctionDeclaration(declar)) {
                const id = declar.id;
                if (id) {
                  beforeBody.push(declar);
                  exportNames.push("default");
                  exportValues.push(t.cloneNode(id));
                  addExportName(id.name, "default");
                } else {
                  exportNames.push("default");
                  exportValues.push(t.toExpression(declar));
                }
                removedPaths.push(path);
              } else {
                // @ts-expect-error TSDeclareFunction is not expected here
                path.replaceWith(buildExportCall("default", declar));
              }
            } else if (path.isExportNamedDeclaration()) {
              const declar = path.node.declaration;

              if (declar) {
                path.replaceWith(declar);

                if (t.isFunction(declar)) {
                  const name = declar.id!.name;
                  addExportName(name, name);
                  beforeBody.push(declar);
                  exportNames.push(name);
                  exportValues.push(t.cloneNode(declar.id!));
                  removedPaths.push(path);
                } else if (t.isClass(declar)) {
                  const name = declar.id!.name;
                  exportNames.push(name);
                  exportValues.push(t.buildUndefinedNode());
                  variableIds.push(t.cloneNode(declar.id!));
                  path.replaceWith(
                    t.expressionStatement(
                      t.assignmentExpression(
                        "=",
                        t.cloneNode(declar.id!),
                        t.toExpression(declar),
                      ),
                    ),
                  );
                  addExportName(name, name);
                } else {
                  if (t.isVariableDeclaration(declar)) {
                    // Convert top-level variable declarations to "var",
                    // because they must be hoisted
                    declar.kind = "var";
                  }
                  for (const name of Object.keys(
                    t.getBindingIdentifiers(declar),
                  )) {
                    addExportName(name, name);
                  }
                }
              } else {
                const specifiers = path.node.specifiers;
                if (specifiers?.length) {
                  if (path.node.source) {
                    if (path.node.phase === "defer") {
                      throw path.buildCodeFrameError(
                        "Transforming `export defer ... from '...'` is not supported yet.",
                      );
                    }
                    for (const specifier of specifiers) {
                      explicitExports.add(
                        getExportSpecifierName(
                          specifier.exported,
                          stringSpecifiers,
                        ),
                      );
                      if (
                        t.isExportNamespaceSpecifier(specifier) &&
                        specifier.exportsFilter
                      ) {
                        throw path.buildCodeFrameError(
                          "Transforming `export { x, y } as ns from '...'` is not supported yet.",
                        );
                      }
                    }
                    pushModule(path.node.source.value, "exports", specifiers);
                    path.remove();
                  } else {
                    const nodes = [];

                    for (const specifier of specifiers) {
                      // @ts-expect-error This isn't an "export ... from" declaration
                      // because path.node.source is falsy, so the local specifier exists.
                      const { local, exported } = specifier;

                      const binding = scope.getBinding(local.name);
                      const exportedName = getExportSpecifierName(
                        exported,
                        stringSpecifiers,
                      );
                      // hoisted function export
                      if (
                        binding &&
                        t.isFunctionDeclaration(binding.path.node)
                      ) {
                        exportNames.push(exportedName);
                        exportValues.push(t.cloneNode(local));
                      }
                      // Named and default imports publish through their dependency setter.
                      else if (!binding && !importedValues.has(local.name)) {
                        nodes.push(buildExportCall(exportedName, local));
                      }
                      addExportName(local.name, exportedName);
                    }

                    path.replaceWithMultiple(nodes);
                  }
                } else {
                  path.remove();
                }
              }
            }
          }

          // Star exports must never take precedence over an explicit name, regardless of setter order.
          let explicitNames: t.Identifier | undefined;
          explicitExports.delete("default");
          explicitExports.delete("__esModule");
          if (hasStar && explicitExports.size) {
            const hasProto = explicitExports.delete(protoKey);
            explicitNames = scope.generateUidIdentifier("explicitNames");
            beforeBody.push(
              t.variableDeclaration("var", [
                t.variableDeclarator(
                  t.cloneNode(explicitNames),
                  t.objectExpression([
                    t.objectProperty(t.identifier(protoKey), t.nullLiteral()),
                    ...Array.from(explicitExports, name =>
                      t.objectProperty(
                        t.stringLiteral(name),
                        t.numericLiteral(1),
                      ),
                    ),
                  ]),
                ),
              ]),
            );
            if (hasProto) {
              // An assignment to a null-prototype object also works in ES5.
              beforeBody.push(
                template.statement("NAMES.__proto__ = 1;")({
                  NAMES: explicitNames.name,
                }),
              );
            }
          }

          let publish: string | undefined;
          modules.forEach(function (specifiers) {
            const setterBody = [];
            const target = scope.generateUid(specifiers.key);
            const exportNames: string[] = [];
            const exportValues: t.Expression[] = [];
            const keys = new Map<string, string>();

            for (let specifier of specifiers.imports) {
              if (t.isImportNamespaceSpecifier(specifier)) {
                setterBody.push(
                  t.expressionStatement(
                    t.assignmentExpression(
                      "=",
                      specifier.local,
                      t.identifier(target),
                    ),
                  ),
                );
              } else if (t.isImportDefaultSpecifier(specifier)) {
                specifier = t.importSpecifier(
                  specifier.local,
                  t.identifier("default"),
                );
              }

              if (t.isImportSpecifier(specifier)) {
                const { imported } = specifier;
                setterBody.push(
                  t.expressionStatement(
                    t.assignmentExpression(
                      "=",
                      specifier.local,
                      t.memberExpression(
                        t.identifier(target),
                        specifier.imported,
                        /* computed */ imported.type === "StringLiteral",
                      ),
                    ),
                  ),
                );
                for (const name of exportMap[specifier.local.name] ?? []) {
                  exportNames.push(name);
                  exportValues.push(t.cloneNode(specifier.local));
                  keys.set(
                    name,
                    getExportSpecifierName(imported, stringSpecifiers),
                  );
                }
              }
            }

            if (specifiers.exports.length || exportNames.length) {
              // Batch all forwards in this setter if it re-exports any imported local.
              const live = keys.size ? { target, keys } : undefined;
              if (live && !publish) {
                publish = scope.generateUid("publishChanges");
                beforeBody.push(
                  ...buildPublishChanges({
                    PREVIOUS: scope.generateUidIdentifier("published"),
                    PUBLISH: publish,
                    EXPORT: exportIdent,
                  }),
                );
              }
              let hasExportStar = false;

              for (const node of specifiers.exports) {
                if (t.isExportAllDeclaration(node)) {
                  hasExportStar = true;
                } else if (t.isExportSpecifier(node)) {
                  const exportedName = getExportSpecifierName(
                    node.exported,
                    stringSpecifiers,
                  );
                  exportNames.push(exportedName);
                  live?.keys.set(
                    exportedName,
                    getExportSpecifierName(node.local, stringSpecifiers),
                  );
                  exportValues.push(
                    t.memberExpression(
                      t.identifier(target),
                      node.local,
                      t.isStringLiteral(node.local),
                    ),
                  );
                } else if (t.isExportNamespaceSpecifier(node)) {
                  // export * as ns from "mod"
                  exportNames.push(
                    getExportSpecifierName(node.exported, stringSpecifiers),
                  );
                  exportValues.push(t.identifier(target));
                } else {
                  // export v from "mod"
                  exportNames.push(node.exported.name);
                  live?.keys.set(node.exported.name, "default");
                  exportValues.push(
                    t.memberExpression(
                      t.identifier(target),
                      t.identifier("default"),
                    ),
                  );
                }
              }

              setterBody.push(
                ...constructExportCall(
                  path,
                  t.identifier(live ? publish! : exportIdent),
                  exportNames,
                  exportValues,
                  hasExportStar ? t.identifier(target) : null,
                  stringSpecifiers,
                  explicitNames,
                  live,
                ),
              );
            }

            sources.push(t.stringLiteral(specifiers.key));
            setters.push(
              t.functionExpression(
                null,
                [t.identifier(target)],
                t.blockStatement(setterBody),
              ),
            );
          });

          let moduleName = getModuleName(this.file.opts, options);
          // @ts-expect-error todo(flow->ts): do not reuse variables
          if (moduleName) moduleName = t.stringLiteral(moduleName);

          path.scope.hoistVariables((id, hasInit) => {
            variableIds.push(id);
            if (!hasInit && id.name in exportMap) {
              for (const exported of exportMap[id.name]) {
                exportNames.push(exported);
                exportValues.push(t.buildUndefinedNode());
              }
            }
          });

          if (variableIds.length) {
            beforeBody.unshift(
              t.variableDeclaration(
                "var",
                variableIds.map(id => t.variableDeclarator(id)),
              ),
            );
          }

          if (exportNames.length) {
            beforeBody.push(
              ...constructExportCall(
                path,
                t.identifier(exportIdent),
                exportNames,
                exportValues,
                null,
                stringSpecifiers,
              ),
            );
          }

          path.traverse(
            {
              "AssignmentExpression|UpdateExpression"(
                path: NodePath<t.AssignmentExpression | t.UpdateExpression>,
              ) {
                if (reassignmentVisited.has(path.node)) return;
                reassignmentVisited.add(path.node);

                const arg = path.isAssignmentExpression()
                  ? path.get("left")
                  : path.get("argument");

                if (arg.isObjectPattern() || arg.isArrayPattern()) {
                  const exprs: t.SequenceExpression["expressions"] = [
                    path.node,
                  ];
                  for (const name of Object.keys(arg.getBindingIdentifiers())) {
                    if (
                      this.scope.getBinding(name) !==
                      path.scope.getBinding(name)
                    ) {
                      return;
                    }
                    const exportedNames = this.exports[name];
                    if (!exportedNames) continue;
                    for (const exportedName of exportedNames) {
                      exprs.push(
                        this.buildCall(exportedName, t.identifier(name))
                          .expression,
                      );
                    }
                  }
                  path.replaceWith(t.sequenceExpression(exprs));
                  return;
                }

                if (!arg.isIdentifier()) return;

                const name = arg.node.name;

                // redeclared in this scope
                if (this.scope.getBinding(name) !== path.scope.getBinding(name))
                  return;

                const exportedNames = this.exports[name];
                if (!exportedNames) return;

                let node: t.Expression = path.node;

                // if it is a non-prefix update expression (x++ etc)
                // then we must replace with the expression (_export('x', x + 1), x++)
                // in order to ensure the same update expression value
                const isPostUpdateExpression = t.isUpdateExpression(node, {
                  prefix: false,
                });
                if (isPostUpdateExpression) {
                  node = t.binaryExpression(
                    // @ts-expect-error The operator of a post-update expression must be "++" | "--"
                    node.operator[0],
                    t.unaryExpression(
                      "+",
                      t.cloneNode(
                        // @ts-expect-error node is UpdateExpression
                        node.argument,
                      ),
                    ),
                    t.numericLiteral(1),
                  );
                }

                for (const exportedName of exportedNames) {
                  node = this.buildCall(exportedName, node).expression;
                }

                if (isPostUpdateExpression) {
                  node = t.sequenceExpression([node, path.node]);
                }

                path.replaceWith(node);
              },
            },
            {
              exports: exportMap,
              buildCall: buildExportCall,
              scope,
            } satisfies ReassignmentVisitorState,
          );

          for (const path of removedPaths) {
            path.remove();
          }

          const hasTLA = t.traverseFast(path.node, node => {
            if (t.isFunction(node)) return t.traverseFast.skip;
            if (t.isAwaitExpression(node)) {
              return t.traverseFast.stop;
            }
          });

          path.node.body = [
            buildTemplate({
              SYSTEM_REGISTER: t.memberExpression(
                t.identifier(systemGlobal),
                t.identifier("register"),
              ),
              BEFORE_BODY: beforeBody,
              MODULE_NAME: moduleName,
              SETTERS: t.arrayExpression(setters),
              EXECUTE: t.functionExpression(
                null,
                [],
                t.blockStatement(path.node.body),
                false,
                hasTLA,
              ),
              SOURCES: t.arrayExpression(sources),
              EXPORT_IDENTIFIER: t.identifier(exportIdent),
              CONTEXT_IDENTIFIER: t.identifier(contextIdent),
            }),
          ];
          path.requeue(path.get("body.0"));
        },
      },
    }),
  };
});
