import { template, types as t } from "@babel/core";
import type { NodePath, Visitor, Scope } from "@babel/core";
import { walkUpTransparentExprWrappers } from "@babel/helper-skip-transparent-expression-wrappers";

import type { ModuleMetadata } from "./normalize-and-load-metadata.ts";

interface RewriteReferencesVisitorState {
  exported: Map<any, any>;
  metadata: ModuleMetadata;
  requeueInParent: (path: NodePath) => void;
  scope: Scope;
  imported: Map<any, any>;
  buildImportReference: (
    [source, importName, localName]: readonly [string, string, string],
    identNode: t.Identifier | t.CallExpression | t.JSXIdentifier,
  ) => any;
  seen: WeakSet<object>;
}

interface RewriteBindingInitVisitorState {
  exported: Map<any, any>;
  metadata: ModuleMetadata;
  requeueInParent: (path: NodePath) => void;
  scope: Scope;
  seen: WeakSet<object>;
  hoistedVars: Set<string>;
}

function isExportedProgramBinding(
  programScope: Scope,
  scope: Scope,
  exported: Map<any, any>,
  name: string,
) {
  return (
    exported.has(name) &&
    programScope.getBinding(name) === scope.getBinding(name)
  );
}

function isInType(path: NodePath) {
  do {
    switch (path.parent.type) {
      case "TSTypeAnnotation":
      case "TSTypeAliasDeclaration":
      case "TSTypeReference":
      case "TypeAnnotation":
      case "TypeAlias":
        return true;
      case "ExportSpecifier":
        return (
          (
            path.parentPath.parent as
              t.ExportDefaultDeclaration | t.ExportNamedDeclaration
          ).exportKind === "type"
        );
      default:
        if (path.parentPath.isStatement() || path.parentPath.isExpression()) {
          return false;
        }
    }
  } while ((path = path.parentPath));
}

export default function rewriteLiveReferences(
  programPath: NodePath<t.Program>,
  metadata: ModuleMetadata,
  wrapReference: (ref: t.Expression, payload: unknown) => null | t.Expression,
) {
  const imported = new Map();
  const exported = new Map();
  const requeueInParent = (path: NodePath) => {
    // Manually re-queue `exports.default =` expressions so that the ES3
    // transform has an opportunity to convert them. Ideally this would
    // happen automatically from the replaceWith above. See #4140 for
    // more info.
    programPath.requeue(path);
  };

  for (const [source, data] of metadata.source) {
    for (const [localName, importName] of data.imports) {
      imported.set(localName, [source, importName, null]);
    }
    for (const localName of data.importsNamespace) {
      imported.set(localName, [source, null, localName]);
    }
  }

  for (const [local, data] of metadata.local) {
    let exportMeta = exported.get(local);
    if (!exportMeta) {
      exportMeta = [];
      exported.set(local, exportMeta);
    }

    exportMeta.push(...data.names);
  }

  const seen = new WeakSet<object>();

  // Rewrite initialization of bindings to update exports.
  const rewriteBindingInitVisitorState: RewriteBindingInitVisitorState = {
    metadata,
    requeueInParent,
    scope: programPath.scope,
    exported, // local name => exported name list
    seen,
    hoistedVars: new Set(),
  };
  programPath.traverse(
    // eslint-disable-next-line @typescript-eslint/no-use-before-define
    rewriteBindingInitVisitor,
    rewriteBindingInitVisitorState,
  );

  // Rewrite reads/writes from imports and exports to have the correct behavior.
  const rewriteReferencesVisitorState: RewriteReferencesVisitorState = {
    seen,
    metadata,
    requeueInParent,
    scope: programPath.scope,
    imported, // local / import
    exported, // local name => exported name list
    buildImportReference([source, importName, localName], identNode) {
      const meta = metadata.source.get(source)!;
      meta.referenced = true;

      if (localName) {
        if (meta.wrap) {
          // @ts-expect-error Fixme: we should handle the case when identNode is a JSXIdentifier
          identNode = wrapReference(identNode, meta.wrap) ?? identNode;
        }
        return identNode;
      }

      let namespace: t.Expression = t.identifier(meta.name);
      if (meta.wrap) {
        namespace = wrapReference(namespace, meta.wrap) ?? namespace;
      }

      if (importName === "default" && meta.interop === "node-default") {
        return namespace;
      }

      const computed = metadata.stringSpecifiers.has(importName);

      return t.memberExpression(
        namespace,
        computed ? t.stringLiteral(importName) : t.identifier(importName),
        computed,
      );
    },
  };
  // eslint-disable-next-line @typescript-eslint/no-use-before-define
  programPath.traverse(rewriteReferencesVisitor, rewriteReferencesVisitorState);
}

/**
 * A visitor to inject export update statements during binding initialization.
 */
const rewriteBindingInitVisitor: Visitor<RewriteBindingInitVisitorState> = {
  FunctionParent(path) {
    path.skip();
  },
  ClassDeclaration(path) {
    if (!path.parentPath.isProgram()) return;

    const { requeueInParent, exported, metadata } = this;

    const { id } = path.node;
    if (!id) throw new Error("Expected class to have a name");
    const localName = id.name;

    const exportNames = exported.get(localName) || [];
    if (exportNames.length > 0) {
      const statement = t.expressionStatement(
        // eslint-disable-next-line @typescript-eslint/no-use-before-define
        buildBindingExportAssignmentExpression(
          metadata,
          exportNames,
          t.identifier(localName),
          path.scope,
        ),
      );
      // @ts-expect-error todo(flow->ts): avoid mutations
      statement._blockHoist = path.node._blockHoist;

      requeueInParent(path.insertAfter(statement)[0]);
    }
  },
  VariableDeclaration(path) {
    const {
      requeueInParent,
      exported,
      metadata,
      scope: programScope,
      seen,
      hoistedVars,
    } = this;

    if (seen.has(path.node)) return;
    seen.add(path.node);

    const isVar = path.node.kind === "var";
    if (!isVar && path.scope !== programScope) return;
    if (path.parentPath.isForXStatement({ left: path.node })) return;

    const isExportedLocal = (localName: string) =>
      isExportedProgramBinding(programScope, path.scope, exported, localName);

    const canRewriteInline = (decl: t.VariableDeclarator) => {
      const { id, init } = decl;
      return (
        t.isIdentifier(id) &&
        isExportedLocal(id.name) &&
        !t.isArrowFunctionExpression(init) &&
        (!t.isFunctionExpression(init) || !!init.id) &&
        (!t.isClassExpression(init) || !!init.id)
      );
    };

    if (
      path.parentPath.isForStatement({ init: path.node }) &&
      path
        .get("declarations")
        .some(
          decl =>
            !canRewriteInline(decl.node) &&
            Object.keys(decl.getOuterBindingIdentifiers()).some(
              isExportedLocal,
            ),
        )
    ) {
      const isAttachedToProgram = (p: NodePath) => {
        let cur: NodePath | null = p;
        while (cur && cur !== programScope.path) {
          if (cur.removed || !cur.node || !cur.parentPath) return false;
          if (cur.parentPath.node !== cur.node) {
            if (cur.parent !== cur.parentPath.node) return false;
            const container =
              cur.listKey != null
                ? (cur.parentPath.node as unknown as Record<string, unknown>)[
                    cur.listKey
                  ]
                : cur.container;
            if (
              Array.isArray(container)
                ? !container.includes(cur.node)
                : (container as Record<PropertyKey, unknown> | null)?.[
                    cur.key!
                  ] !== cur.node
            ) {
              return false;
            }
          }
          cur = cur.parentPath;
        }
        return cur === programScope.path;
      };

      const hasOtherDeclaration = (name: string) => {
        const binding = programScope.getOwnBinding(name);
        if (!binding) return false;
        if (
          binding.kind === "hoisted" &&
          binding.path.isFunctionDeclaration() &&
          isAttachedToProgram(binding.path)
        ) {
          return true;
        }
        const isKeptVarDecl = (declPath: NodePath) => {
          const varDecl = declPath.parentPath;
          if (
            !varDecl?.isVariableDeclaration({ kind: "var" }) ||
            varDecl.node.declare
          ) {
            return false;
          }
          if (varDecl.node === path.node) return false;
          if (!isAttachedToProgram(declPath)) return false;
          return (
            !varDecl.parentPath?.isForStatement({ init: varDecl.node }) ||
            seen.has(varDecl.node)
          );
        };
        return (
          (binding.kind === "var" && isKeptVarDecl(binding.path)) ||
          binding.constantViolations.some(isKeptVarDecl)
        );
      };

      for (const name of Object.keys(path.getOuterBindingIdentifiers())) {
        if (!hoistedVars.has(name) && !hasOtherDeclaration(name)) {
          programScope.push({ id: t.identifier(name) });
          hoistedVars.add(name);
        }
      }

      const expressions: t.Expression[] = [];
      for (const decl of path.node.declarations) {
        if (!decl.init) continue;
        if ("typeAnnotation" in decl.id) {
          decl.id.typeAnnotation = null;
        }
        if (canRewriteInline(decl)) {
          const assign = t.assignmentExpression(
            "=",
            decl.id as t.Identifier,
            // eslint-disable-next-line @typescript-eslint/no-use-before-define
            buildBindingExportAssignmentExpression(
              metadata,
              exported.get((decl.id as t.Identifier).name),
              decl.init,
              path.scope,
              seen,
            ),
          );
          seen.add(assign);
          expressions.push(assign);
        } else {
          const assign = t.assignmentExpression(
            "=",
            decl.id as t.LVal,
            decl.init,
          );
          seen.add(assign);
          expressions.push(assign);
          for (const localName of Object.keys(
            t.getOuterBindingIdentifiers(decl.id),
          )) {
            if (isExportedLocal(localName)) {
              expressions.push(
                // eslint-disable-next-line @typescript-eslint/no-use-before-define
                buildBindingExportAssignmentExpression(
                  metadata,
                  exported.get(localName),
                  t.identifier(localName),
                  path.scope,
                  seen,
                ),
              );
            }
          }
        }
      }

      path.replaceWith(
        expressions.length === 1
          ? expressions[0]
          : t.sequenceExpression(expressions),
      );
      requeueInParent(path);
      return;
    }

    const statements: t.Statement[] = [];
    for (const decl of path.get("declarations")) {
      const { id } = decl.node;
      let { init } = decl.node;
      if (canRewriteInline(decl.node)) {
        if (!init) {
          if (isVar) {
            // This variable might have already been assigned to, and the
            // uninitalized declaration doesn't set it to `undefined` and does
            // not updated the exported value.
            continue;
          } else {
            init = t.buildUndefinedNode();
          }
        }
        // eslint-disable-next-line @typescript-eslint/no-use-before-define
        decl.node.init = buildBindingExportAssignmentExpression(
          metadata,
          exported.get((id as t.Identifier).name),
          init,
          path.scope,
        );
        requeueInParent(decl.get("init") as NodePath);
      } else {
        for (const localName of Object.keys(
          decl.getOuterBindingIdentifiers(),
        )) {
          if (isExportedLocal(localName)) {
            const statement = t.expressionStatement(
              // eslint-disable-next-line @typescript-eslint/no-use-before-define
              buildBindingExportAssignmentExpression(
                metadata,
                exported.get(localName),
                t.identifier(localName),
                path.scope,
              ),
            );
            // @ts-expect-error todo(flow->ts): avoid mutations
            statement._blockHoist = path.node._blockHoist;

            statements.unshift(statement);
          }
        }
      }
    }

    if (statements.length > 0) {
      let targetPath: NodePath = path;
      while (targetPath.parentPath?.isLabeledStatement()) {
        targetPath = targetPath.parentPath;
      }
      const inserted = path.insertAfter(statements);
      if (targetPath.isBlockStatement()) {
        requeueInParent(targetPath);
      } else {
        for (const stmt of inserted) {
          requeueInParent(stmt);
        }
      }
    }
  },
};

const buildBindingExportAssignmentExpression = (
  metadata: ModuleMetadata,
  exportNames: string[],
  localExpr: t.Expression,
  scope: Scope,
  seen?: WeakSet<object>,
) => {
  const exportsObjectName = metadata.exportName;
  for (
    let currentScope: Scope | undefined = scope;
    currentScope != null;
    currentScope = currentScope.parent
  ) {
    if (currentScope.hasOwnBinding(exportsObjectName)) {
      currentScope.rename(exportsObjectName);
    }
  }
  return (exportNames || []).reduce((expr, exportName) => {
    // class Foo {} export { Foo, Foo as Bar };
    // as
    // class Foo {} exports.Foo = exports.Bar = Foo;
    const { stringSpecifiers } = metadata;
    const computed = stringSpecifiers.has(exportName);
    const assignment = t.assignmentExpression(
      "=",
      t.memberExpression(
        t.identifier(exportsObjectName),
        computed ? t.stringLiteral(exportName) : t.identifier(exportName),
        /* computed */ computed,
      ),
      expr,
    );
    seen?.add(assignment);
    return assignment;
  }, localExpr);
};

const buildImportThrow = (localName: string) => {
  return template.expression.ast`
    (function() {
      throw new Error('"' + '${localName}' + '" is read-only.');
    })()
  `;
};

const rewriteReferencesVisitor: Visitor<RewriteReferencesVisitorState> = {
  ReferencedIdentifier(path) {
    const { seen, buildImportReference, scope, imported, requeueInParent } =
      this;
    if (seen.has(path.node)) return;
    seen.add(path.node);

    const localName = path.node.name;

    const importData = imported.get(localName);
    if (importData) {
      if (isInType(path)) {
        throw path.buildCodeFrameError(
          `Cannot transform the imported binding "${localName}" since it's also used in a type annotation. ` +
            `Please strip type annotations using @babel/preset-typescript or @babel/preset-flow.`,
        );
      }

      const localBinding = path.scope.getBinding(localName);
      const rootBinding = scope.getBinding(localName);

      // redeclared in this scope
      if (rootBinding !== localBinding) return;

      const ref = buildImportReference(importData, path.node);

      // Preserve the binding location so that sourcemaps are nicer.
      ref.loc = path.node.loc;

      // `(f)()` calls `f` too, so it needs `(0, _m.f)()` like `f()`
      const outer = walkUpTransparentExprWrappers(path);
      if (
        (outer.parentPath.isCallExpression({ callee: outer.node }) ||
          outer.parentPath.isOptionalCallExpression({ callee: outer.node }) ||
          outer.parentPath.isTaggedTemplateExpression({ tag: outer.node })) &&
        t.isMemberExpression(ref)
      ) {
        path.replaceWith(t.sequenceExpression([t.numericLiteral(0), ref]));
      } else if (path.isJSXIdentifier() && t.isMemberExpression(ref)) {
        const { object, property } = ref;
        if (ref.computed || !t.isIdentifier(object)) {
          // e.g. `_m["a b"]` or, with lazy imports, `_m().a`
          throw path.buildCodeFrameError(
            `Cannot transform the imported binding "${localName}" since it's used as a JSX element name, ` +
              `and its reference can't be represented as a JSX member expression. ` +
              `Please transform JSX using @babel/plugin-transform-react-jsx.`,
          );
        }
        path.replaceWith(
          t.jsxMemberExpression(
            t.jsxIdentifier(object.name),
            t.jsxIdentifier((property as t.Identifier).name),
          ),
        );
      } else {
        path.replaceWith(ref);
      }

      requeueInParent(path);

      // The path could have been replaced with an identifier that would
      // otherwise be re-visited, so we skip processing its children.
      path.skip();
    }
  },

  UpdateExpression(path) {
    const {
      scope,
      seen,
      imported,
      exported,
      requeueInParent,
      buildImportReference,
    } = this;

    if (seen.has(path.node)) return;

    seen.add(path.node);

    const arg = path.get("argument");

    // No change needed
    if (arg.isMemberExpression()) return;

    const update = path.node;

    if (arg.isIdentifier()) {
      const localName = arg.node.name;

      // redeclared in this scope
      if (scope.getBinding(localName) !== path.scope.getBinding(localName)) {
        return;
      }

      const exportedNames = exported.get(localName);
      const importData = imported.get(localName);

      if (exportedNames?.length > 0 || importData) {
        if (importData) {
          path.replaceWith(
            t.assignmentExpression(
              (update.operator[0] + "=") as t.AssignmentExpression["operator"],
              buildImportReference(importData, arg.node),
              buildImportThrow(localName),
            ),
          );
        } else if (update.prefix) {
          // ++foo
          // =>   exports.foo = ++foo
          path.replaceWith(
            buildBindingExportAssignmentExpression(
              this.metadata,
              exportedNames,
              t.cloneNode(update),
              path.scope,
            ),
          );
        } else {
          // foo++
          // =>   (ref = i++, exports.i = i, ref)
          const ref = scope.generateDeclaredUidIdentifier(localName);

          path.replaceWith(
            t.sequenceExpression([
              t.assignmentExpression(
                "=",
                t.cloneNode(ref),
                t.cloneNode(update),
              ),
              buildBindingExportAssignmentExpression(
                this.metadata,
                exportedNames,
                t.identifier(localName),
                path.scope,
              ),
              t.cloneNode(ref),
            ]),
          );
        }
      }
    }

    requeueInParent(path);
    path.skip();
  },

  AssignmentExpression: {
    exit(path) {
      const {
        scope,
        seen,
        imported,
        exported,
        requeueInParent,
        buildImportReference,
      } = this;

      if (seen.has(path.node)) return;
      seen.add(path.node);

      const left = path.get("left");

      // No change needed
      if (left.isMemberExpression()) return;

      if (left.isIdentifier()) {
        // Simple update-assign foo += 1; export { foo };
        // =>   exports.foo =  (foo += 1);
        const localName = left.node.name;

        // redeclared in this scope
        if (scope.getBinding(localName) !== path.scope.getBinding(localName)) {
          return;
        }

        const exportedNames = exported.get(localName);
        const importData = imported.get(localName);
        if (exportedNames?.length > 0 || importData) {
          const assignment = path.node;

          if (importData) {
            assignment.left = buildImportReference(importData, left.node);

            assignment.right = t.sequenceExpression([
              assignment.right,
              buildImportThrow(localName),
            ]);
          }

          const { operator } = assignment;
          let newExpr;
          if (operator === "=") {
            newExpr = assignment;
          } else if (
            operator === "&&=" ||
            operator === "||=" ||
            operator === "??="
          ) {
            newExpr = t.assignmentExpression(
              "=",
              assignment.left,
              t.logicalExpression(
                operator.slice(0, -1) as t.LogicalExpression["operator"],
                t.cloneNode(assignment.left) as t.Expression,
                assignment.right,
              ),
            );
          } else {
            newExpr = t.assignmentExpression(
              "=",
              assignment.left,
              t.binaryExpression(
                operator.slice(0, -1) as t.BinaryExpression["operator"],
                t.cloneNode(assignment.left) as t.Expression,
                assignment.right,
              ),
            );
          }

          path.replaceWith(
            buildBindingExportAssignmentExpression(
              this.metadata,
              exportedNames,
              newExpr,
              path.scope,
            ),
          );

          requeueInParent(path);

          path.skip();
        }
      } else {
        const ids = left.getOuterBindingIdentifiers();
        const programScopeIds = Object.keys(ids).filter(
          localName =>
            scope.getBinding(localName) === path.scope.getBinding(localName),
        );
        const id = programScopeIds.find(localName => imported.has(localName));

        if (id) {
          path.node.right = t.sequenceExpression([
            path.node.right,
            buildImportThrow(id),
          ]);
        }

        // Complex ({a, b, c} = {}); export { a, c };
        // =>   ({a, b, c} = {}), (exports.a = a, exports.c = c);
        const items: t.Expression[] = [];
        programScopeIds.forEach(localName => {
          const exportedNames = exported.get(localName) || [];
          if (exportedNames.length > 0) {
            items.push(
              buildBindingExportAssignmentExpression(
                this.metadata,
                exportedNames,
                t.identifier(localName),
                path.scope,
              ),
            );
          }
        });

        if (items.length > 0) {
          const outer = walkUpTransparentExprWrappers(path);
          let node: t.Node = t.sequenceExpression(items);
          if (outer.parentPath.isExpressionStatement()) {
            node = t.expressionStatement(node);
            // @ts-expect-error todo(flow->ts): avoid mutations
            node._blockHoist = outer.parentPath.node._blockHoist;
          }

          const statement = outer.insertAfter(node)[0];
          requeueInParent(statement);
        }
      }
    },
  },
  ForXStatement(path) {
    const { scope, node } = path;
    const { left } = node;
    const { exported, imported, scope: programScope } = this;

    if (!t.isVariableDeclaration(left)) {
      let didTransformExport = false,
        importConstViolationName;
      const loopBodyScope = path.get("body").scope;
      for (const name of Object.keys(t.getOuterBindingIdentifiers(left))) {
        if (programScope.getBinding(name) === scope.getBinding(name)) {
          if (exported.has(name)) {
            didTransformExport = true;
            if (loopBodyScope.hasOwnBinding(name)) {
              loopBodyScope.rename(name);
            }
          }
          if (imported.has(name) && !importConstViolationName) {
            importConstViolationName = name;
          }
        }
      }
      if (!didTransformExport && !importConstViolationName) {
        return;
      }

      path.ensureBlock();
      const bodyPath = path.get("body") as NodePath<t.BlockStatement>;

      const newLoopId = scope.generateUidIdentifierBasedOnNode(left);
      path
        .get("left")
        .replaceWith(
          t.variableDeclaration("let", [
            t.variableDeclarator(t.cloneNode(newLoopId)),
          ]),
        );
      scope.registerDeclaration(path.get("left"));

      if (didTransformExport) {
        bodyPath.unshiftContainer(
          "body",
          t.expressionStatement(t.assignmentExpression("=", left, newLoopId)),
        );
      }
      if (importConstViolationName) {
        bodyPath.unshiftContainer(
          "body",
          t.expressionStatement(buildImportThrow(importConstViolationName)),
        );
      }
    } else if (left.kind === "var") {
      const exportedLocals: string[] = [];
      for (const name of Object.keys(t.getOuterBindingIdentifiers(left))) {
        if (isExportedProgramBinding(programScope, scope, exported, name)) {
          exportedLocals.push(name);
        }
      }
      if (exportedLocals.length === 0) {
        return;
      }

      path.ensureBlock();
      const bodyPath = path.get("body") as NodePath<t.BlockStatement>;
      const loopBodyScope = bodyPath.scope;

      const statements = exportedLocals.map(name => {
        if (loopBodyScope !== scope && loopBodyScope.hasOwnBinding(name)) {
          loopBodyScope.rename(name);
        }
        return t.expressionStatement(
          buildBindingExportAssignmentExpression(
            this.metadata,
            exported.get(name),
            t.identifier(name),
            loopBodyScope,
          ),
        );
      });
      for (const stmt of bodyPath.unshiftContainer("body", statements)) {
        this.requeueInParent(stmt);
      }
    }
  },
};
