import type NodePath from "./index.ts";
import type * as t from "@babel/types";
import { walkUpTransparentExprWrappers } from "./lib/transparent-expr-wrappers.ts";

function isCallee(path: NodePath): boolean {
  const { node, parentPath } = walkUpTransparentExprWrappers(path);
  return parentPath.isCallExpression({ callee: node });
}

// This file contains Babels metainterpreter that can evaluate static code.

const VALID_OBJECT_CALLEES = ["Number", "String", "Math"] as const;
const VALID_IDENTIFIER_CALLEES = [
  "isFinite",
  "isNaN",
  "parseFloat",
  "parseInt",
  "decodeURI",
  "decodeURIComponent",
  "encodeURI",
  "encodeURIComponent",
  "btoa",
  "atob",
] as const;

const MAX_STRING_LENGTH = 8_000_000;

type MethodFilter = ((receiver: any, args: any[]) => boolean) | null;

// Allowlists of the methods that the evaluator is allowed to call. Babel calls
// the real method on values that come from the code being compiled, so a method
// can only be listed here if:
// - it is deterministic and does not depend on the environment running Babel;
// - it runs in time linear in the size of its arguments and of its result
//   (so nothing that has to do with RegExps)
// - it doesn't allow very big values from small inputs, unless its filter can
//   guess from the arguments how big its result is going to be.

const VALID_STATIC_METHODS: Record<
  (typeof VALID_OBJECT_CALLEES)[number],
  ReadonlyMap<string, MethodFilter>
> = {
  Math: new Map([
    ["abs", null],
    ["acos", null],
    ["acosh", null],
    ["asin", null],
    ["asinh", null],
    ["atan", null],
    ["atan2", null],
    ["atanh", null],
    ["cbrt", null],
    ["ceil", null],
    ["clz32", null],
    ["cos", null],
    ["cosh", null],
    ["exp", null],
    ["expm1", null],
    ["f16round", null],
    ["floor", null],
    ["fround", null],
    ["hypot", null],
    ["imul", null],
    ["log", null],
    ["log10", null],
    ["log1p", null],
    ["log2", null],
    ["max", null],
    ["min", null],
    ["pow", null],
    // "random", // Not deterministic
    ["round", null],
    ["sign", null],
    ["sin", null],
    ["sinh", null],
    ["sqrt", null],
    ["sumPrecise", null],
    ["tan", null],
    ["tanh", null],
    ["trunc", null],
  ]),
  Number: new Map([
    ["isFinite", null],
    ["isInteger", null],
    ["isNaN", null],
    ["isSafeInteger", null],
    ["parseFloat", null],
    ["parseInt", null],
  ]),
  String: new Map([
    ["fromCharCode", null],
    ["fromCodePoint", null],
    // "raw", // Meant to be called as a template tag: String.raw`...`
  ]),
};

const VALID_STRING_METHODS: ReadonlyMap<string, MethodFilter> = new Map<
  string,
  MethodFilter
>([
  ["at", null],
  ["charAt", null],
  ["charCodeAt", null],
  ["codePointAt", null],
  ["concat", null],
  // "constructor",
  ["endsWith", null],
  ["includes", null],
  ["indexOf", null],
  ["isWellFormed", null],
  ["lastIndexOf", null],
  // "localeCompare", // Locale-dependent
  // "match",    // RegExp
  // "matchAll", // RegExp
  // Normalization can expand a character to up to 18 characters (e.g. U+FDFA)
  ["normalize", (str: string) => str.length * 18 <= MAX_STRING_LENGTH],
  [
    "padEnd",
    (_, [maxLength]) =>
      typeof maxLength === "number" && maxLength <= MAX_STRING_LENGTH,
  ],
  [
    "padStart",
    (_, [maxLength]) =>
      typeof maxLength === "number" && maxLength <= MAX_STRING_LENGTH,
  ],
  [
    "repeat",
    (str: string, [count]) =>
      typeof count === "number" && str.length * count <= MAX_STRING_LENGTH,
  ],
  // "replace",    // RegExp
  // "replaceAll", // RegExp
  // "search",     // RegExp
  ["slice", null],
  // "split",      // Allocates potentially huge arrays
  ["startsWith", null],
  ["substring", null],
  // "toLocaleLowerCase", // Locale-dependent
  // "toLocaleUpperCase", // Locale-dependent
  ["toLowerCase", null],
  ["toString", null],
  ["toUpperCase", null],
  ["toWellFormed", null],
  ["trim", null],
  ["trimEnd", null],
  ["trimLeft", null],
  ["trimRight", null],
  ["trimStart", null],
  ["valueOf", null],
  // Annex B, so implementation-dependent
  // "substr",
  // "anchor", "big", "blink", "bold", "fixed", "fontcolor", "fontsize",
  // "italics", "link", "small", "strike", "sub", "sup",
]);

const VALID_NUMBER_METHODS: ReadonlyMap<string, MethodFilter> = new Map([
  // "constructor",
  ["toExponential", null],
  ["toFixed", null],
  // "toLocaleString", // Locale-dependent
  ["toPrecision", null],
  ["toString", null],
  ["valueOf", null],
]);

function isValidObjectCallee(
  val: string,
): val is (typeof VALID_OBJECT_CALLEES)[number] {
  return VALID_OBJECT_CALLEES.includes(
    // @ts-expect-error val is a string
    val,
  );
}

function isValidIdentifierCallee(
  val: string,
): val is NonNullable<(typeof VALID_IDENTIFIER_CALLEES)[number]> {
  return VALID_IDENTIFIER_CALLEES.includes(
    // @ts-expect-error val is a string
    val,
  );
}

/**
 * Walk the input `node` and statically evaluate if it's truthy.
 *
 * Returning `true` when we're sure that the expression will evaluate to a
 * truthy value, `false` if we're sure that it will evaluate to a falsy
 * value and `undefined` if we aren't sure. Because of this please do not
 * rely on coercion when using this method and check with === if it's false.
 *
 * For example do:
 *
 *   if (t.evaluateTruthy(node) === false) falsyLogic();
 *
 * **AND NOT**
 *
 *   if (!t.evaluateTruthy(node)) falsyLogic();
 *
 */

export function evaluateTruthy(this: NodePath): boolean | undefined {
  const res = this.evaluate();
  if (res.confident) return !!res.value;
}

type State = {
  confident: boolean;
  deoptPath: NodePath | null;
  seen: Map<t.Node, Result>;
};

type Result = {
  resolved: boolean;
  value?: any;
};
/**
 * Deopts the evaluation
 */
function deopt(path: NodePath | null, state: State) {
  if (!state.confident) return;
  state.deoptPath = path;
  state.confident = false;
}

const Globals = new Map([
  ["undefined", undefined],
  ["Infinity", Infinity],
  ["NaN", NaN],
]);

/**
 * Whether the `var` declaration at `declaration` has always run by the time
 * `reference` (which comes after it in the source) runs.
 *
 * Walks up from the declaration to the closest node that also contains the
 * reference. Every step on the way must run its child unconditionally, in
 * order: a statement in a block, a declarator in a declaration, or the `init`
 * of a `for` statement. Anything else (`if`, loop bodies, `switch` cases,
 * `try`, labeled statements, ...) may skip the declaration.
 *
 * Function boundaries need no special handling: a reference in a nested
 * function only counts as safe if the function itself sits after the
 * declaration in a block that is guaranteed to have run it.
 */
function isVarDeclarationReachedBefore(
  declaration: NodePath,
  reference: NodePath,
): boolean {
  // Ancestors that run the declaration unconditionally and in order. This is a
  // contiguous chain starting from the declaration, usually just the
  // declaration statement and the enclosing function body.
  const sequentialAncestors = new Set<t.Node>();
  for (
    let child = declaration, parent = child.parentPath;
    parent != null && isSequentialStep(child, parent);
    child = parent, parent = child.parentPath
  ) {
    sequentialAncestors.add(parent.node);
  }

  // The first ancestor of the reference found in the chain is the closest
  // common ancestor. If that one is not in the chain, no higher one is.
  for (let p = reference.parentPath; p; p = p.parentPath) {
    if (sequentialAncestors.has(p.node)) return true;
  }
  return false;
}

function isSequentialStep(child: NodePath, parent: NodePath): boolean {
  const { listKey, key } = child;
  return (
    (listKey === "declarations" && parent.isVariableDeclaration()) ||
    (listKey === "body" &&
      (parent.isBlockStatement() ||
        parent.isProgram() ||
        parent.isStaticBlock() ||
        parent.isTSModuleBlock())) ||
    (listKey === "consequent" && parent.isSwitchCase()) ||
    (key === "init" && parent.isForStatement()) ||
    (key === "declaration" && parent.isExportNamedDeclaration()) ||
    // `break` cannot target a label from inside a variable declaration
    (key === "body" &&
      parent.isLabeledStatement() &&
      child.isVariableDeclaration())
  );
}

/**
 * We wrap the _evaluate method so we can track `seen` nodes, we push an item
 * to the map before we actually evaluate it so we can deopt on self recursive
 * nodes such as:
 *
 *   var g = a ? 1 : 2,
 *       a = g * this.foo
 */
function evaluateCached(path: NodePath, state: State): any {
  const { node } = path;
  const { seen } = state;

  if (seen.has(node)) {
    const existing = seen.get(node)!;
    if (existing.resolved) {
      return existing.value;
    } else {
      deopt(path, state);
      return;
    }
  } else {
    const item: Result = { resolved: false };
    seen.set(node, item);

    const val = _evaluate(path, state);
    // By this point we'll have already build the too-long string (e.g. by
    // concatenating two strings), but its length is still of the same order of
    // magnitude as the limit (because thinkgs like .repeat are handled before
    // calling the method itself).
    if (typeof val === "string" && val.length > MAX_STRING_LENGTH) {
      deopt(path, state);
      return;
    }
    if (state.confident) {
      item.resolved = true;
      item.value = val;
    }
    return val;
  }
}

function _evaluate(path: NodePath, state: State): any {
  if (!state.confident) return;

  if (path.isSequenceExpression()) {
    const exprs = path.get("expressions");
    return evaluateCached(exprs[exprs.length - 1], state);
  }

  if (
    path.isStringLiteral() ||
    path.isNumericLiteral() ||
    path.isBooleanLiteral()
  ) {
    return path.node.value;
  }

  if (path.isNullLiteral()) {
    return null;
  }

  if (path.isTemplateLiteral()) {
    return evaluateQuasis(path, path.node.quasis, state);
  }

  if (
    path.isTaggedTemplateExpression() &&
    path.get("tag").isMemberExpression()
  ) {
    const object = path.get("tag.object") as NodePath;
    const {
      // @ts-expect-error todo(flow->ts): possible bug, object is can be any expression and so name might be undefined
      node: { name },
    } = object;
    const property = path.get("tag.property") as NodePath;

    if (
      object.isIdentifier() &&
      name === "String" &&
      // todo(flow->ts): was changed from getBinding(name, true)
      //  should this be hasBinding(name, true) as the binding is never used later?
      !path.scope.getBinding(name) &&
      property.isIdentifier() &&
      property.node.name === "raw"
    ) {
      return evaluateQuasis(path, path.node.quasi.quasis, state, true);
    }
  }

  if (path.isConditionalExpression()) {
    const testResult = evaluateCached(path.get("test"), state);
    if (!state.confident) return;
    if (testResult) {
      return evaluateCached(path.get("consequent"), state);
    } else {
      return evaluateCached(path.get("alternate"), state);
    }
  }

  if (
    path.isExpressionWrapper() ||
    path.isTSAsExpression() ||
    path.isTSSatisfiesExpression() ||
    path.isTSTypeAssertion() ||
    path.isTSNonNullExpression() ||
    path.isTSInstantiationExpression()
  ) {
    // Runtime-transparent expression wrappers such as type assertions.
    return evaluateCached(path.get("expression"), state);
  }

  // "foo".length, "foo"[0]
  if (path.isMemberExpression() && !isCallee(path)) {
    const property = path.get("property");
    const object = path.get("object");

    if (object.isLiteral()) {
      // @ts-expect-error todo(flow->ts): instead of typeof - would it be better to check type of ast node?
      const value = object.node.value;
      const type = typeof value;

      let key = null;
      if (path.node.computed) {
        key = evaluateCached(property, state);
        if (!state.confident) return;
      } else if (property.isIdentifier()) {
        key = property.node.name;
      }
      if (
        (type === "number" || type === "string") &&
        key != null &&
        (typeof key === "number" || typeof key === "string")
      ) {
        return value[key];
      }
    }
  }

  if (path.isReferencedIdentifier()) {
    const binding = path.scope.getBinding(path.node.name);

    if (binding) {
      if (
        binding.constantViolations.length > 0 ||
        // @ts-expect-error comparing undefined and number
        path.node.start < binding.path.node.end
      ) {
        deopt(binding.path, state);
        return;
      }
      if (
        binding.kind === "var" &&
        !isVarDeclarationReachedBefore(binding.path, path)
      ) {
        deopt(binding.path, state);
        return;
      }
      if (binding.hasValue) {
        return binding.value;
      }
    }

    const name = path.node.name;
    if (Globals.has(name)) {
      if (!binding) {
        return Globals.get(name);
      }
      deopt(binding.path, state);
      return;
    }

    if (!binding) {
      deopt(path, state);
      return;
    }

    const bindingPath = binding.path;
    if (!bindingPath.isVariableDeclarator()) {
      deopt(bindingPath, state);
      return;
    }
    const idPath = bindingPath.get("id");
    if (!idPath.isIdentifier()) {
      deopt(idPath, state);
      return;
    }
    const initPath = bindingPath.get("init");
    // @ts-expect-error FIXME: evaluateCached does not accept NodePath<null>
    const value = evaluateCached(initPath, state);
    if (typeof value === "object" && value !== null && binding.references > 1) {
      // @ts-expect-error FIXME: deopt does not accept NodePath<null>
      deopt(initPath, state);
      return;
    }
    return value;
  }

  if (path.isUnaryExpression({ prefix: true })) {
    if (path.node.operator === "void") {
      // we don't need to evaluate the argument to know what this will return
      return undefined;
    }

    const argument = path.get("argument");
    if (
      path.node.operator === "typeof" &&
      (argument.isFunction() || argument.isClass())
    ) {
      return "function";
    }

    const arg = evaluateCached(argument, state);
    if (!state.confident) return;
    switch (path.node.operator) {
      case "!":
        return !arg;
      case "+":
        return +arg;
      case "-":
        return -arg;
      case "~":
        return ~arg;
      case "typeof":
        return typeof arg;
    }
  }

  if (path.isArrayExpression()) {
    const arr = [];
    const elems = path.get("elements");
    for (const elem of elems) {
      // @ts-expect-error FIXME: better types
      const elemValue = elem.evaluate();

      if (elemValue.confident) {
        arr.push(elemValue.value);
      } else {
        deopt(elemValue.deopt, state);
        return;
      }
    }
    return arr;
  }

  if (path.isObjectExpression()) {
    const obj = {};
    const props = path.get("properties");
    for (const prop of props) {
      if (prop.isObjectMethod() || prop.isSpreadElement()) {
        deopt(prop, state);
        return;
      }
      const keyPath = prop.get("key");
      let key;
      if (prop.node.computed) {
        key = keyPath.evaluate();
        if (!key.confident) {
          deopt(key.deopt, state);
          return;
        }
        key = key.value;
      } else if (keyPath.isIdentifier()) {
        key = keyPath.node.name;
      } else {
        key = (
          keyPath.node as t.StringLiteral | t.NumericLiteral | t.BigIntLiteral
        ).value;
      }
      const valuePath = prop.get("value");
      let value = valuePath.evaluate();
      if (!value.confident) {
        deopt(value.deopt, state);
        return;
      }
      value = value.value;
      if (!prop.node.computed && !prop.node.shorthand && key === "__proto__") {
        if (typeof value === "object" || typeof value === "function") {
          Object.setPrototypeOf(obj, value);
        }
      } else {
        Object.defineProperty(obj, key, {
          value,
          configurable: true,
          enumerable: true,
          writable: true,
        });
      }
    }
    return obj;
  }

  if (path.isLogicalExpression()) {
    // If we are confident that the left side of an && is false, or the left
    // side of an || is true, we can be confident about the entire expression
    const wasConfident = state.confident;
    const left = evaluateCached(path.get("left"), state);
    const leftConfident = state.confident;
    state.confident = wasConfident;
    const right = evaluateCached(path.get("right"), state);
    const rightConfident = state.confident;

    switch (path.node.operator) {
      case "||":
        // TODO consider having a "truthy type" that doesn't bail on
        // left uncertainty but can still evaluate to truthy.
        state.confident = leftConfident && (!!left || rightConfident);
        if (!state.confident) return;

        return left || right;
      case "&&":
        state.confident = leftConfident && (!left || rightConfident);
        if (!state.confident) return;

        return left && right;
      case "??":
        state.confident = leftConfident && (left != null || rightConfident);
        if (!state.confident) return;

        return left ?? right;
    }
  }

  if (path.isBinaryExpression()) {
    const left = evaluateCached(path.get("left"), state);
    if (!state.confident) return;
    const right = evaluateCached(path.get("right"), state);
    if (!state.confident) return;

    switch (path.node.operator) {
      case "-":
        return left - right;
      case "+":
        return left + right;
      case "/":
        return left / right;
      case "*":
        return left * right;
      case "%":
        return left % right;
      case "**":
        return left ** right;
      case "<":
        return left < right;
      case ">":
        return left > right;
      case "<=":
        return left <= right;
      case ">=":
        return left >= right;
      case "==":
        return left == right; // eslint-disable-line eqeqeq
      case "!=":
        return left != right; // eslint-disable-line eqeqeq
      case "===":
        return left === right;
      case "!==":
        return left !== right;
      case "|":
        return left | right;
      case "&":
        return left & right;
      case "^":
        return left ^ right;
      case "<<":
        return left << right;
      case ">>":
        return left >> right;
      case ">>>":
        return left >>> right;
    }
  }

  if (path.isCallExpression()) {
    const callee = path.get("callee");
    let context;
    let func;
    let filter: MethodFilter | undefined;

    // Number(1);
    if (
      callee.isIdentifier() &&
      !path.scope.getBinding(callee.node.name) &&
      (isValidObjectCallee(callee.node.name) ||
        isValidIdentifierCallee(callee.node.name))
    ) {
      func = globalThis[callee.node.name];
    }

    if (callee.isMemberExpression() && !callee.node.computed) {
      const object = callee.get("object");
      const property = callee.get("property");

      if (property.isIdentifier()) {
        const key = property.node.name;

        if (
          object.isIdentifier() &&
          isValidObjectCallee(object.node.name) &&
          !path.scope.getBinding(object.node.name)
        ) {
          const methods = VALID_STATIC_METHODS[object.node.name];
          if (methods.has(key)) {
            context = globalThis[object.node.name];
            if (Object.hasOwn(context, key)) {
              func = context[key as keyof typeof context];
              filter = methods.get(key);
            }
          }
        } else if (
          VALID_STRING_METHODS.has(key) ||
          VALID_NUMBER_METHODS.has(key)
        ) {
          const value = evaluateCached(object, state);
          if (!state.confident) return;

          if (typeof value === "string" && VALID_STRING_METHODS.has(key)) {
            context = value;
            func = String.prototype[key as keyof string];
            filter = VALID_STRING_METHODS.get(key);
          } else if (
            typeof value === "number" &&
            VALID_NUMBER_METHODS.has(key)
          ) {
            context = value;
            func = Number.prototype[key as keyof number];
            filter = VALID_NUMBER_METHODS.get(key);
          }
        }
      }
    }

    if (func) {
      const args = path.get("arguments").map(arg => evaluateCached(arg, state));
      if (!state.confident) return;

      if (filter && !filter(context, args)) {
        deopt(path, state);
        return;
      }

      return (func as (...args: unknown[]) => unknown).apply(context, args);
    }
  }

  deopt(path, state);
}

function evaluateQuasis(
  path: NodePath<t.TaggedTemplateExpression | t.TemplateLiteral>,
  quasis: any[],
  state: State,
  raw = false,
) {
  let str = "";

  let i = 0;
  const exprs = (
    path.isTemplateLiteral()
      ? path.get("expressions")
      : path.get("quasi.expressions")
  ) as NodePath<t.Expression>[];

  for (const elem of quasis) {
    // not confident, evaluated an expression we don't like
    if (!state.confident) break;

    // add on element
    str += raw ? elem.value.raw : elem.value.cooked;

    // add on interpolated expression if it's present
    const expr = exprs[i++];
    if (expr) str += String(evaluateCached(expr, state));
  }

  if (!state.confident) return;
  return str;
}

/**
 * Walk the input `node` and statically evaluate it.
 *
 * Returns an object in the form `{ confident, value, deopt }`. `confident`
 * indicates whether or not we had to drop out of evaluating the expression
 * because of hitting an unknown node that we couldn't confidently find the
 * value of, in which case `deopt` is the path of said node.
 *
 * Example:
 *
 *   t.evaluate(parse("5 + 5")) // { confident: true, value: 10 }
 *   t.evaluate(parse("!true")) // { confident: true, value: false }
 *   t.evaluate(parse("foo + foo")) // { confident: false, value: undefined, deopt: NodePath }
 *
 */

export function evaluate(this: NodePath): {
  confident: boolean;
  value: any;
  deopt: NodePath | null;
} {
  const state: State = {
    confident: true,
    deoptPath: null,
    seen: new Map(),
  };
  let value = evaluateCached(this, state);
  if (!state.confident) value = undefined;

  return {
    confident: state.confident,
    deopt: state.deoptPath,
    value: value,
  };
}
