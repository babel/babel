import { declare } from "@babel/helper-plugin-utils";
import type { NodePath, Scope, Visitor, PluginPass } from "@babel/core";
import { types as t } from "@babel/core";

import {
  getLoopBodyBindings,
  getUsageInBody,
  isVarInLoopHead,
  isVarInForStatementInit,
  moveCapturingTestAndUpdateIntoBody,
  wrapLoopBody,
} from "./loop.ts";
import { validateUsage } from "./validation.ts";

export interface Options {
  tdz?: boolean;
  throwIfClosureRequired?: boolean;
}

// `conflictingFunctionsVisitor` renames the functions whose bindings are
// `hoisted`. Such a binding is registered for a function declaration, which
// another plugin can then turn into something else (e.g. a `var`) without
// updating the binding. Its name is one that a function or class declaration
// has when the pass starts or when the first declaration is transformed:
// functions created later in the pass get a new name from `scope.generateUid`,
// keep the name of the declaration they replace, or are in an expression,
// where the search does not look. Skipping the search for other names avoids
// walking the whole block for every declaration, which costs
// O(declarations × statements).
const declaredFunctionNames = new WeakMap<
  PluginPass,
  { names: Set<string>; updated: boolean }
>();

function addDeclaredFunctionNames(state: PluginPass, names: Set<string>) {
  t.traverseFast(state.file.ast.program, node => {
    if (
      (t.isFunctionDeclaration(node) || t.isClassDeclaration(node)) &&
      node.id
    ) {
      names.add(node.id.name);
    }
  });
}

function mayDeclareFunctionNamed(state: PluginPass, names: string[]) {
  let declared = declaredFunctionNames.get(state);
  if (!declared) {
    declared = { names: new Set(), updated: false };
    declaredFunctionNames.set(state, declared);
  }
  if (!declared.updated) {
    addDeclaredFunctionNames(state, declared.names);
    declared.updated = true;
  }
  return names.some(name => declared.names.has(name));
}

export default declare((api, opts: Options) => {
  api.assertVersion(REQUIRED_VERSION("^7.0.0-0 || ^8.0.0"));

  const { throwIfClosureRequired = false, tdz: tdzEnabled = false } = opts;
  if (typeof throwIfClosureRequired !== "boolean") {
    throw new Error(`.throwIfClosureRequired must be a boolean, or undefined`);
  }
  if (typeof tdzEnabled !== "boolean") {
    throw new Error(`.tdz must be a boolean, or undefined`);
  }

  return {
    name: "transform-block-scoping",

    pre() {
      const names = new Set<string>();
      addDeclaredFunctionNames(this, names);
      declaredFunctionNames.set(this, { names, updated: false });
    },

    visitor: {
      Loop(path: NodePath<t.Loop>, state) {
        const isForStatement = path.isForStatement();
        const headPath = isForStatement
          ? path.get("init")
          : path.isForXStatement()
            ? path.get("left")
            : null;

        let needsBodyWrap = false;
        const markNeedsBodyWrap = () => {
          if (throwIfClosureRequired) {
            throw path.buildCodeFrameError(
              "Compiling let/const in this block would add a closure " +
                "(throwIfClosureRequired).",
            );
          }
          needsBodyWrap = true;
        };

        if (path.isForStatement()) moveCapturingTestAndUpdateIntoBody(path);

        const body = path.get("body");
        let bodyScope: Scope | null | undefined;
        if (body.isBlockStatement()) {
          bodyScope = body.scope;
        }
        const bindings = getLoopBodyBindings(path);
        for (const binding of bindings) {
          const { capturedInClosure } = getUsageInBody(binding, path);
          if (capturedInClosure) markNeedsBodyWrap();
        }

        const captured: string[] = [];
        const updatedBindingsUsages = new Map<
          string,
          NodePath<t.Identifier>[]
        >();

        if (headPath && isBlockScoped(headPath)) {
          const names = Object.keys(headPath.getBindingIdentifiers());
          const headScope = headPath.scope;

          for (let name of names) {
            if (bodyScope?.hasOwnBinding(name)) continue; // shadowed

            let binding = headScope.getOwnBinding(name);
            if (!binding) {
              headScope.crawl();
              binding = headScope.getOwnBinding(name)!;
            }
            const {
              usages,
              capturedInClosure,
              hasConstantViolations,
              capturedInHeadClosure,
              headUsages,
            } = getUsageInBody(binding, path);

            if (
              headScope.parent!.hasBinding(name) ||
              headScope.parent!.hasGlobal(name)
            ) {
              // If the binding is not captured, there is no need
              // of adding it to the closure param. However, rename
              // it if it shadows an outer binding, because the
              // closure will be moved to an outer level.
              const newName = headScope.generateUid(name);
              headScope.rename(name, newName);
              name = newName;
            }

            if (capturedInHeadClosure && binding.constantViolations.length) {
              // A closure created in the loop head (e.g. the `f` in
              // `for (let i = 0, f = () => i; ...)`) closes over the
              // one-time environment used to evaluate the head, which is
              // never updated again once the loop starts iterating. Rename
              // the binding's uses in the head to a separate binding, and
              // only copy it to the per-iteration binding after the whole
              // initializer has run:
              //   for (let _i = 0, f = () => _i, i = _i; ...)
              const headName = headScope.generateUid(name);
              const declarationIds = (
                binding.path as NodePath<t.VariableDeclarator>
              )
                .get("id")
                .getBindingIdentifierPaths(true)[name];
              for (const usage of [...declarationIds, ...headUsages]) {
                usage.replaceWith(t.identifier(headName));
              }
              headPath.pushContainer(
                "declarations",
                t.variableDeclarator(
                  t.identifier(name),
                  t.identifier(headName),
                ),
              );
              headScope.crawl();
            }

            if (capturedInClosure) {
              markNeedsBodyWrap();
              captured.push(name);
            }

            if (isForStatement && hasConstantViolations) {
              updatedBindingsUsages.set(name, usages);
            }
          }
        }

        if (needsBodyWrap) {
          const varPath = wrapLoopBody(
            path,
            captured,
            updatedBindingsUsages,
            state,
          );

          if (headPath?.isVariableDeclaration()) {
            // If we wrap the loop body, we transform the var
            // declaration in the loop head now, to avoid
            // invalid references that break other plugins:
            //
            //  for (let head of x) {
            //    let i = head;
            //    setTimeout(() => i);
            //  }
            //
            // would become
            //
            //  function _loop() {
            //    let i = head;
            //    setTimeout(() => i);
            //  }
            //  for (let head of x) _loop();
            //
            // which references `head` in a scope where it's not visible.
            //
            // wrapLoopBody moved the loop body to `_loop` (where captured
            // head bindings are shadowed by its params), and might have moved
            // the loop itself. Get fresh paths and bindings, so that TDZ checks
            // are not injected based on stale references.
            let loopPath = varPath.getSibling(
              (varPath.key as number) + 1,
            ) as NodePath;
            while (loopPath.isLabeledStatement()) {
              loopPath = loopPath.get("body");
            }
            loopPath.scope.crawl();
            transformBlockScopedVariable(
              loopPath.get(
                isForStatement ? "init" : "left",
              ) as NodePath<t.VariableDeclaration>,
              state,
              tdzEnabled,
            );
          }

          const initPath = varPath.get("declarations.0.init");
          const fnPath = initPath.isCallExpression()
            ? (initPath.get("arguments.0") as NodePath<t.FunctionExpression>)
            : (initPath as NodePath<t.FunctionExpression>);
          fnPath.unwrapFunctionEnvironment();
        }
      },

      VariableDeclaration(path, state) {
        transformBlockScopedVariable(path, state, tdzEnabled);
      },

      // Class declarations are block-scoped: if there is
      // a class declaration in a nested block that conflicts
      // with an outer block-scoped binding, rename it.
      // TODO: Should this be moved to the classes plugin?
      ClassDeclaration(path) {
        const { id } = path.node;
        if (!id) return;

        const { scope } = path.parentPath;
        if (
          !isVarScope(scope) &&
          scope.parent!.hasBinding(id.name, { noUids: true })
        ) {
          path.scope.rename(id.name);
        }
      },
    },
  };
});

const conflictingFunctionsVisitor: Visitor<{ names: string[] }> = {
  Scope(path, { names }) {
    for (const name of names) {
      const binding = path.scope.getOwnBinding(name);
      if (binding?.kind === "hoisted") {
        path.scope.rename(name);
      }
    }
  },
  "Expression|Declaration"(path) {
    path.skip();
  },
};

function transformBlockScopedVariable(
  path: NodePath<t.VariableDeclaration>,
  state: PluginPass,
  tdzEnabled: boolean,
) {
  if (!isBlockScoped(path)) return;

  const dynamicTDZNames = validateUsage(path, state, tdzEnabled);

  path.node.kind = "var";

  const bindingNames = Object.keys(path.getBindingIdentifiers());
  for (const name of bindingNames) {
    const binding = path.scope.getOwnBinding(name);
    if (!binding) continue;
    binding.kind = "var";
  }

  const isLoopBodyDeclaration = isInLoop(path) && !isVarInLoopHead(path);
  const isNestedForStatementInit =
    isVarInForStatementInit(path) && isInLoop(path.parentPath);
  const shouldInitLoopDeclaration =
    isLoopBodyDeclaration || isNestedForStatementInit;

  if (shouldInitLoopDeclaration || dynamicTDZNames.length > 0) {
    for (const decl of path.node.declarations) {
      // We explicitly add `void 0` to cases like
      //  for (;;) { let a; }
      // to make sure that `a` doesn't keep the value from
      // the previous iteration.
      decl.init ??= t.buildUndefinedNode();
    }
  }

  const blockScope = path.scope;
  const varScope =
    blockScope.getFunctionParent() || blockScope.getProgramParent();

  if (varScope !== blockScope) {
    for (const name of bindingNames) {
      let newName = name;
      if (
        // We pass `noUids` true because, if `name` was a generated
        // UID, it has been used to declare the current variable in
        // a nested scope and thus we don't need to assume that it
        // may be declared (but not registered yet) in an upper one.
        blockScope.parent!.hasBinding(name, { noUids: true }) ||
        blockScope.parent!.hasGlobal(name)
      ) {
        newName = blockScope.generateUid(name);
        blockScope.rename(name, newName);
      }

      blockScope.moveBindingTo(newName, varScope);
    }
  }

  if (mayDeclareFunctionNamed(state, bindingNames)) {
    blockScope.path.traverse(conflictingFunctionsVisitor, {
      names: bindingNames,
    });
  }

  // Pushing to the loop's own scope would place the sentinel at the start of
  // its body, overwriting the values assigned by the loop head. Initialize it
  // before the loop instead.
  const tdzScope = isVarInLoopHead(path) ? path.scope.parent! : path.scope;
  for (const name of dynamicTDZNames) {
    tdzScope.push({
      id: t.identifier(name),
      init: state.addHelper("temporalUndefined"),
    });
  }
}

function isLetOrConst(
  kind: t.VariableDeclaration["kind"],
): kind is "let" | "const" {
  return kind === "let" || kind === "const";
}

function isInLoop(path: NodePath<t.Node>): boolean {
  if (!path.parentPath) return false;
  if (path.parentPath.isLoop()) return true;
  if (path.parentPath.isFunctionParent()) return false;
  return isInLoop(path.parentPath);
}

function isBlockScoped(
  path: NodePath<t.Node | null>,
): path is NodePath<t.VariableDeclaration> {
  const { node } = path;
  if (!t.isVariableDeclaration(node)) return false;
  const { kind } = node;
  if (kind === "using" || kind === "await using") {
    throw path.buildCodeFrameError(
      `The ${kind} declaration should be first transformed by \`@babel/plugin-transform-explicit-resource-management\`.`,
    );
  } else if (!isLetOrConst(kind)) {
    return false;
  }

  return true;
}

export function isVarScope(scope: Scope) {
  return scope.path.isFunctionParent() || scope.path.isProgram();
}
