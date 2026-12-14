import type { NodePath, Scope, Visitor, PluginPass } from "@babel/core";
import { types as t } from "@babel/core";

// Once a let/const becomes a var, a function declared with the same name in a
// nested block would be hoisted over it (Annex B), so that function has to be
// renamed.
//
// Looking for these functions in all the scopes under each let/const would
// take quadratic time. Instead, the statements of a function, program or
// expression are walked once, when their first let/const is converted: the
// walk collects the hoisted bindings of the nested blocks, which are rare, by
// name. A let/const with one of these names checks where they are now. If
// other plugins moved them since, the scopes under the let/const are searched
// instead.
//
// Hoisted bindings are function declarations, or the vars that
// @babel/plugin-transform-block-scoped-functions replaced them with.
//
// The search does not enter expressions, but some statements are moved out of
// a loop body or a do expression to a function or the other way around: the
// functions in them are checked before they move.

// A hoisted binding of a nested block.
interface NestedFunction {
  scope: Scope;
  name: string;
  // Its name is changed when it is renamed.
  id: t.Identifier;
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
    const binding = scope.bindings[name];
    if (binding.kind === "hoisted") {
      state.functions.push({ scope, name, id: binding.identifier });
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
const statementsVisitor: Visitor<WalkState> = {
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

interface NestedFunctionsVisitors {
  // The paths already have a scope from the initial crawl or from the main
  // traversal, so it is not computed again.
  unscoped: Visitor<WalkState>;
  // The same visitor, for when some paths do not have a scope yet.
  scoped: Visitor<WalkState>;
}

const nestedFunctionsVisitorsCache = new WeakMap<
  typeof t,
  NestedFunctionsVisitors
>();

// The walk does not enter expressions and the other statements. Their types
// come from the @babel/core that runs the plugin, which can be older than the
// one it imports: its @babel/traverse throws for a visitor of a node type that
// it does not know.
function getNestedFunctionsVisitors(types: typeof t) {
  let visitors = nestedFunctionsVisitorsCache.get(types);
  if (visitors === undefined) {
    const skippedTypes = [
      ...types.FLIPPED_ALIAS_KEYS.Expression,
      ...types.FLIPPED_ALIAS_KEYS.Statement,
    ].filter(type => !compoundStatementTypes.has(type));
    const visitor: Visitor<WalkState> = {
      ...statementsVisitor,
      [skippedTypes.join("|") as `${string}|${string}`](path: NodePath) {
        path.skip();
      },
    };
    visitors = {
      unscoped: { ...visitor, noScope: true },
      scoped: visitor,
    };
    nestedFunctionsVisitorsCache.set(types, visitors);
  }
  return visitors;
}

function collectNestedFunctions(
  path: NodePath,
  scope: Scope,
  visitors: NestedFunctionsVisitors,
) {
  const state: WalkState = { scope, functions: [], missingScope: false };
  path.traverse(visitors.unscoped, state);
  if (state.missingScope) {
    state.functions = [];
    path.traverse(visitors.scoped, state);
  }
  return state.functions;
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

// A block can have several scopes after it is moved, so the binding may
// already have been renamed through another one.
function getHoistedBinding(scope: Scope, name: string) {
  const binding = scope.getOwnBinding(name);
  return binding?.kind === "hoisted" && binding.identifier.name === name
    ? binding
    : undefined;
}

function renameFunction(scope: Scope, name: string) {
  if (getHoistedBinding(scope, name)) scope.rename(name);
}

// The names of the let/const declarations that were converted to a var, by
// the block nodes of their scopes: their bindings are now vars.
type Converted = Map<t.Node, Set<string>>;

function isFunctionOrProgramScope(scope: Scope) {
  return scope.path.isFunctionParent() || scope.path.isProgram();
}

// Whether a let/const named `name` is declared in `scope` or in the scopes
// around it, up to the closest function or program.
function hasEnclosingBlockScoped(
  name: string,
  scope: Scope | undefined,
  converted: Converted,
) {
  for (; scope; scope = scope.parent) {
    if (
      declaresLetConst(scope, name) ||
      converted.get(scope.block)?.has(name)
    ) {
      return true;
    }
    if (isFunctionOrProgramScope(scope)) return false;
  }
  return false;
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
  } else if (root.type === "BlockStatement") {
    statements = root.body;
  } else {
    return true;
  }
  return statements.some(isCompoundStatement);
}

// The hoisted bindings of the nested blocks, by name.
type NestedFunctions = Map<string, NestedFunction[]>;

function addNestedFunctions(
  nestedFunctions: NestedFunctions,
  functions: NestedFunction[],
) {
  for (const fn of functions) {
    const list = nestedFunctions.get(fn.name);
    if (list === undefined) nestedFunctions.set(fn.name, [fn]);
    else list.push(fn);
  }
}

// The nested functions in the statements of `path`, a root or the block of a
// let/const, walked once.
function getNestedFunctions(
  { roots, visitors }: ConflictingFunctionsState,
  path: NodePath,
) {
  let nestedFunctions = roots.get(path.node);
  if (nestedFunctions === undefined) {
    nestedFunctions = new Map();
    if (hasNestedBlocks(path.node)) {
      // Only the body of a function contains statements.
      const body = path.isFunction() ? path.get("body") : path;
      addNestedFunctions(
        nestedFunctions,
        collectNestedFunctions(body, path.scope, visitors),
      );
    }
    roots.set(path.node, nestedFunctions);
  }
  return nestedFunctions;
}

const enum Location {
  // In the scopes that are searched from the let/const.
  Inside,
  Outside,
  // It was moved.
  Unknown,
}

// Whether `path` is still where its parent path says.
function isInParent(path: NodePath, parent: NodePath) {
  const { node, listKey, key } = path;
  if (listKey == null) {
    return (parent.node as any)[key!] === node;
  }
  const list = (parent.node as any)[listKey];
  return list === path.container && list[key!] === node;
}

// Where the hoisted binding `name` of `fnScope` is relative to `scope`.
function locateFunction(fnScope: Scope, name: string, scope: Scope) {
  const binding = getHoistedBinding(fnScope, name);
  if (binding === undefined) return Location.Unknown;
  let inFunctionScope = false;
  for (let path = binding.path; ; ) {
    if (path.node === fnScope.block) {
      inFunctionScope = true;
    } else if (inFunctionScope) {
      if (path.node === scope.block) return Location.Inside;
      if (path.isExpression() || path.isDeclaration()) return Location.Outside;
    }
    const parent = path.parentPath;
    if (parent == null) {
      return inFunctionScope ? Location.Outside : Location.Unknown;
    }
    if (!isInParent(path, parent)) return Location.Unknown;
    path = parent;
  }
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
  // The nested functions in the statements that were walked, by their root
  // node, or by the block node of a nested let/const scope.
  roots: Map<t.Node, NestedFunctions>;
  converted: Converted;
  visitors: NestedFunctionsVisitors;
}

// `types` are the types of the @babel/core that runs the plugin.
export function initConflictingFunctions(state: PluginPass, types: typeof t) {
  const data: ConflictingFunctionsState = {
    roots: new Map(),
    converted: new Map(),
    visitors: getNestedFunctionsVisitors(types),
  };
  state.set("conflictingFunctions", data);
}

function getState(state: PluginPass): ConflictingFunctionsState {
  return state.get("conflictingFunctions");
}

// A loop body that is moved to a closure can no longer be reached from the
// statements around it. In the closure, the functions in its nested blocks
// would be hoisted to the closure instead of the let/const around the loop,
// so check them first. The functions declared directly in the loop body are
// declared in the closure, where they are not hoisted any further, and the
// let/const declarations in the loop move to the closure with them.
export function renameConflictingFunctionsBeforeLoopWrap(
  loop: NodePath<t.Loop>,
  state: PluginPass,
) {
  const { converted, visitors } = getState(state);
  const { body } = loop.node;
  const outerScope = loop.parentPath.scope;
  for (const fn of collectNestedFunctions(loop, loop.scope, visitors)) {
    if (
      fn.scope.block !== body &&
      hasEnclosingBlockScoped(fn.name, outerScope, converted)
    ) {
      renameFunction(fn.scope, fn.name);
    }
  }
}

// Mirrors @babel/plugin-proposal-do-expressions, which moves the statements of
// a do expression to the statements around it if they contain a return
// statement, a loop, a switch statement or a label, and to a function
// otherwise.
const movedStatementsVisitor: Visitor<{ moved: boolean }> = {
  FunctionParent(path) {
    path.skip();
  },
  "ReturnStatement|Loop|SwitchStatement|LabeledStatement"(path, state) {
    state.moved = true;
    path.stop();
  },
};

// The statements of a do expression can be moved to the statements around it,
// into the scopes up to the closest function or program: check its functions
// against the let/const declarations there. The statements around it may have
// been walked already, so its functions are added to what the walk found, for
// the let/const declarations converted later.
export function renameConflictingFunctionsInDoExpression(
  path: NodePath<t.DoExpression>,
  state: PluginPass,
) {
  const movedState = { moved: false };
  path.traverse(movedStatementsVisitor, movedState);
  if (!movedState.moved) return;

  const { roots, converted, visitors } = getState(state);
  const functions = collectNestedFunctions(path, path.scope, visitors);
  for (const fn of functions) {
    if (hasEnclosingBlockScoped(fn.name, fn.scope.parent, converted)) {
      renameFunction(fn.scope, fn.name);
    }
  }
  // If they were not walked yet, they will be after the statements of the do
  // expression are moved.
  const walked = new Set<NestedFunctions>();
  for (let scope: Scope | undefined = path.scope; scope; scope = scope.parent) {
    for (const node of [scope.block, getStatementsRoot(scope.path).node]) {
      const nestedFunctions = roots.get(node);
      if (nestedFunctions !== undefined && !walked.has(nestedFunctions)) {
        walked.add(nestedFunctions);
        addNestedFunctions(nestedFunctions, functions);
      }
    }
    if (isFunctionOrProgramScope(scope)) break;
  }
}

const conflictingFunctionsVisitor: Visitor<{ names: string[] }> = {
  Scope(path, { names }) {
    for (const name of names) renameFunction(path.scope, name);
  },
  "Expression|Declaration"(path) {
    path.skip();
  },
};

// `names` are the bindings of a let/const in `scope` that was just converted
// to a var.
export function renameConflictingFunctions(
  scope: Scope,
  names: string[],
  state: PluginPass,
) {
  const root = getStatementsRoot(scope.path);
  const data = getState(state);
  const { converted } = data;
  let convertedNames = converted.get(scope.block);
  if (convertedNames === undefined) {
    convertedNames = new Set();
    converted.set(scope.block, convertedNames);
  }
  for (const name of names) convertedNames.add(name);

  let nestedFunctions = getNestedFunctions(data, root);
  // The functions of the root in other blocks are outside of a nested
  // let/const, so its block is walked separately, instead of checking where
  // all of them are for each let/const in a block.
  if (scope.path !== root && names.some(name => nestedFunctions.has(name))) {
    nestedFunctions = getNestedFunctions(data, scope.path);
  }
  const moved: string[] = [];
  for (const name of names) {
    // The functions renamed since, through another let/const, cannot
    // conflict.
    const functions = nestedFunctions
      .get(name)
      ?.filter(fn => fn.id.name === name);
    if (functions === undefined) continue;
    const locations = functions.map(fn =>
      locateFunction(fn.scope, name, scope),
    );
    if (locations.includes(Location.Unknown)) {
      moved.push(name);
      continue;
    }
    const outside = functions.filter((fn, i) => {
      if (locations[i] === Location.Outside) return true;
      fn.scope.rename(name);
      return false;
    });
    if (outside.length > 0) nestedFunctions.set(name, outside);
    else nestedFunctions.delete(name);
  }
  if (moved.length > 0) {
    scope.path.traverse(conflictingFunctionsVisitor, { names: moved });
  }
}
