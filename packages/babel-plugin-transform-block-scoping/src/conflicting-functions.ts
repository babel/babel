import type {
  NodePath,
  Scope,
  Visitor,
  VisitorBase,
  PluginPass,
} from "@babel/core";
import { types as t } from "@babel/core";

// Once a let/const becomes a var, a function declared with the same name in a
// nested block would be hoisted over it (Annex B), so that function has to be
// renamed.
//
// The statements of a function, program or expression are walked once, when
// their first let/const is converted (or before a loop body in them is moved
// to a closure): the walk collects the hoisted bindings of the nested blocks,
// which are rare, and renames those that have a let/const with the same name
// in an enclosing scope. The other ones are remembered, so that a let/const
// added to these statements later only needs a lookup.
//
// Hoisted bindings are function declarations, or the vars that
// @babel/plugin-transform-block-scoped-functions replaced them with.
//
// The walk does not enter expressions, but
// @babel/plugin-proposal-do-expressions can move the statements of a do
// expression to the statements around it after they were walked. The
// functions in a do expression are checked when it is entered instead.

// A hoisted binding of a nested block.
interface NestedFunction {
  scope: Scope;
  name: string;
}

// The nested functions that did not conflict with any let/const, by the
// block nodes of their enclosing scopes, by name and by the block nodes of
// their own scopes.
type NestedFunctions = Map<t.Node, Map<string, Map<t.Node, Scope>>>;

function addNestedFunction(
  nestedFunctions: NestedFunctions,
  block: t.Node,
  { scope, name }: NestedFunction,
) {
  let byName = nestedFunctions.get(block);
  if (byName === undefined) {
    byName = new Map();
    nestedFunctions.set(block, byName);
  }
  let functions = byName.get(name);
  if (functions === undefined) {
    functions = new Map();
    byName.set(name, functions);
  }
  functions.set(scope.block, scope);
}

interface WalkState {
  // The functions declared directly in this scope cannot conflict.
  scope: Scope;
  functions: NestedFunction[];
  // Whether a path has no scope yet.
  missingScope: boolean;
}

// The statements that can contain other statements.
const compoundStatementTypes = new Set<string>([
  "BlockStatement",
  "DoWhileStatement",
  "ForInStatement",
  "ForOfStatement",
  "ForStatement",
  "IfStatement",
  "LabeledStatement",
  "SwitchStatement",
  "TryStatement",
  "WhileStatement",
  "WithStatement",
]);

function isCompoundStatement(statement: t.Statement) {
  return compoundStatementTypes.has(statement.type);
}

function collectHoistedBindings(path: NodePath, state: WalkState) {
  const { scope } = path;
  // `scope` is null or undefined if the path was never visited with a scope.
  if (scope == null) {
    state.missingScope = true;
    return;
  }
  // The body of a function or catch clause is in their scope.
  if (scope.block !== path.node || scope === state.scope) return;
  for (const name of Object.keys(scope.bindings)) {
    if (scope.bindings[name].kind === "hoisted") {
      state.functions.push({ scope, name });
    }
  }
}

function visitBlock(
  path: NodePath<t.BlockStatement | t.StaticBlock>,
  state: WalkState,
) {
  collectHoistedBindings(path, state);
  if (!path.node.body.some(isCompoundStatement)) path.skip();
}

// Visits the statements only, skipping the keys that can only contain
// expressions.
const statementsVisitor: VisitorBase<WalkState> = {
  BlockStatement: visitBlock,
  StaticBlock: visitBlock,
  SwitchStatement(path, state) {
    collectHoistedBindings(path, state);
    path.skipKey("discriminant");
  },
  SwitchCase(path) {
    if (!path.node.consequent.some(isCompoundStatement)) path.skip();
    else path.skipKey("test");
  },
  CatchClause(path, state) {
    collectHoistedBindings(path, state);
    path.skipKey("param");
  },
  "IfStatement|WhileStatement|DoWhileStatement"(path) {
    path.skipKey("test");
  },
  ForStatement(path) {
    path.skipKey("test");
    path.skipKey("update");
  },
  "ForInStatement|ForOfStatement"(path) {
    path.skipKey("right");
  },
  LabeledStatement(path) {
    path.skipKey("label");
  },
};

// The walk does not enter expressions and the other statements.
const skippedTypes = [
  ...t.FLIPPED_ALIAS_KEYS.Expression,
  ...t.FLIPPED_ALIAS_KEYS.Statement,
].filter(type => !compoundStatementTypes.has(type));
statementsVisitor[skippedTypes.join("|") as `${string}|${string}`] = path => {
  path.skip();
};

// The paths already have a scope from the initial crawl or from the main
// traversal, so it is not computed again.
const nestedFunctionsVisitor: Visitor<WalkState> = {
  ...statementsVisitor,
  noScope: true,
};

// The same visitor, for when some paths do not have a scope yet.
const scopedNestedFunctionsVisitor: Visitor<WalkState> = {
  ...statementsVisitor,
};

function collectNestedFunctions(path: NodePath, scope: Scope) {
  const state: WalkState = { scope, functions: [], missingScope: false };
  path.traverse(nestedFunctionsVisitor, state);
  if (state.missingScope) {
    state.functions = [];
    path.traverse(scopedNestedFunctionsVisitor, state);
  }
  return state.functions;
}

// The scopes between the scope where `fn` is declared and `root`.
function getEnclosingScopes(fn: NestedFunction, root: NodePath) {
  const scopes: Scope[] = [];
  const rootScope = root.scope;
  for (
    let scope = fn.scope.parent;
    scope && (scope !== rootScope || rootScope.block === root.node);
    scope = scope.parent
  ) {
    scopes.push(scope);
    if (scope === rootScope) break;
  }
  return scopes;
}

function declaresLetConst(scope: Scope, name: string) {
  const binding = scope.getOwnBinding(name);
  return (
    (binding?.kind === "let" || binding?.kind === "const") &&
    binding.path.isVariableDeclarator() &&
    // TypeScript removes `declare let` and `declare const` declarations, so
    // they will never become a var.
    !binding.path.parent.declare
  );
}

function renameFunction(scope: Scope, name: string) {
  if (scope.getOwnBinding(name)?.kind === "hoisted") scope.rename(name);
}

// The names of the let/const declarations that were converted to a var, by
// the block nodes of their scopes: their bindings are now vars.
type Converted = Map<t.Node, Set<string>>;

function declaresBlockScoped(scope: Scope, name: string, converted: Converted) {
  return (
    declaresLetConst(scope, name) ||
    converted.get(scope.block)?.has(name) === true
  );
}

// Whether `root` has statements with nested blocks, where the functions that
// can conflict are declared.
function hasNestedBlocks(root: t.Node) {
  let statements: t.Statement[];
  if (root.type === "Program") {
    statements = root.body;
  } else if (t.isFunction(root)) {
    if (root.body.type !== "BlockStatement") return false;
    statements = root.body.body;
  } else {
    return true;
  }
  return statements.some(isCompoundStatement);
}

function walkStatements(
  root: NodePath,
  converted: Converted,
): NestedFunctions | null {
  if (!hasNestedBlocks(root.node)) return null;
  // Only the body of a function contains statements.
  const functions = collectNestedFunctions(
    root.isFunction() ? root.get("body") : root,
    root.scope,
  );
  if (functions.length === 0) return null;

  const nestedFunctions: NestedFunctions = new Map();
  for (const fn of functions) {
    const { name } = fn;
    const scopes = getEnclosingScopes(fn, root);
    const conflicts = scopes.some(scope =>
      declaresBlockScoped(scope, name, converted),
    );
    if (conflicts) {
      renameFunction(fn.scope, name);
      continue;
    }
    for (const { block } of scopes) {
      addNestedFunction(nestedFunctions, block, fn);
    }
  }
  return nestedFunctions.size > 0 ? nestedFunctions : null;
}

// The closest function, program or expression that contains `path`, without
// going through another expression or declaration.
function getStatementsRoot(path: NodePath) {
  return path.find(
    p =>
      !p.parentPath || p.isProgram() || p.isExpression() || p.isDeclaration(),
  )!;
}

interface ConflictingFunctionsState {
  // The statements that were walked, by their root node.
  roots: Map<t.Node, NestedFunctions | null>;
  converted: Converted;
}

function getState(state: PluginPass): ConflictingFunctionsState {
  let data = state.get("conflictingFunctions");
  if (data === undefined) {
    data = { roots: new Map(), converted: new Map() };
    state.set("conflictingFunctions", data);
  }
  return data;
}

// A loop body that is moved to a closure can no longer be reached from the
// statements around it, so check them first. Then forget the functions of the
// loop body: in the closure, they cannot conflict with the let/const
// declarations around the loop, and the closure declares their vars outside.
export function renameConflictingFunctionsBeforeLoopWrap(
  loop: NodePath<t.Loop>,
  state: PluginPass,
) {
  const root = getStatementsRoot(loop);
  const { roots, converted } = getState(state);
  let nestedFunctions = roots.get(root.node);
  if (nestedFunctions === undefined) {
    nestedFunctions = walkStatements(root, converted);
    roots.set(root.node, nestedFunctions);
  }
  if (nestedFunctions === null) return;
  for (const fn of collectNestedFunctions(loop, loop.scope)) {
    for (const { block } of getEnclosingScopes(fn, root)) {
      nestedFunctions.get(block)?.get(fn.name)?.delete(fn.scope.block);
    }
  }
}

function isFunctionOrProgramScope(scope: Scope) {
  return scope.path.isFunctionParent() || scope.path.isProgram();
}

// The statements of a do expression can be moved to the statements around it
// (when it contains a return statement), into the scopes up to the closest
// function or program: check its functions against the let/const
// declarations there. The statements around it may have been walked already,
// so the functions that do not conflict are added to what the walk found, for
// the let/const declarations added later.
export function renameConflictingFunctionsInDoExpression(
  path: NodePath<t.DoExpression>,
  state: PluginPass,
) {
  const { roots, converted } = getState(state);
  for (const fn of collectNestedFunctions(path, path.scope)) {
    let conflicts = false;
    for (let scope = fn.scope.parent; scope; scope = scope.parent) {
      if (declaresBlockScoped(scope, fn.name, converted)) {
        conflicts = true;
        break;
      }
      if (isFunctionOrProgramScope(scope)) break;
    }
    if (conflicts) {
      renameFunction(fn.scope, fn.name);
      continue;
    }
    // The scopes in the do expression are walked with it.
    for (
      let scope: Scope | undefined = path.scope;
      scope;
      scope = scope.parent
    ) {
      const root = getStatementsRoot(scope.path).node;
      let nestedFunctions = roots.get(root);
      // If they were not walked yet, they will be after the statements of the
      // do expression are moved.
      if (nestedFunctions !== undefined) {
        if (nestedFunctions === null) {
          nestedFunctions = new Map();
          roots.set(root, nestedFunctions);
        }
        addNestedFunction(nestedFunctions, scope.block, fn);
      }
      if (isFunctionOrProgramScope(scope)) break;
    }
  }
}

// `names` are the bindings of a let/const in `scope` that was just converted
// to a var.
export function renameConflictingFunctions(
  scope: Scope,
  names: string[],
  state: PluginPass,
) {
  const root = getStatementsRoot(scope.path);
  const { roots, converted } = getState(state);
  let convertedNames = converted.get(scope.block);
  if (convertedNames === undefined) {
    convertedNames = new Set();
    converted.set(scope.block, convertedNames);
  }
  for (const name of names) convertedNames.add(name);

  const nestedFunctions = roots.get(root.node);
  if (nestedFunctions === undefined) {
    roots.set(root.node, walkStatements(root, converted));
    return;
  }

  // The let/const declarations that were there when the statements were
  // walked are already checked, but this one may have been added later.
  const byName = nestedFunctions?.get(scope.block);
  if (byName === undefined) return;
  for (const name of names) {
    const functions = byName.get(name);
    if (functions === undefined) continue;
    // They are renamed now, and conflict with nothing else.
    byName.delete(name);
    for (const scope of functions.values()) renameFunction(scope, name);
  }
}
