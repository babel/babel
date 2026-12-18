import { types as t } from "@babel/core";
import type { NodePath, Scope } from "@babel/core";
import annotateAsPure from "@babel/helper-annotate-as-pure";
import { isExtractedKey, isMovedHeritage } from "./misc.ts";

// Class bodies are always strict: the code moved out of a class that is in
// sloppy code must be kept strict.

function hasUseStrict(fn: t.Function): boolean {
  return (
    t.isBlockStatement(fn.body) &&
    fn.body.directives.some(d => d.value.value === "use strict")
  );
}

// Assigning to a declared variable does not depend on strict mode, unless it
// is the name of a function expression.
function assignsDeclaredVariables(target: t.Node, scope: Scope): boolean {
  switch (target.type) {
    case "VariableDeclaration":
      return true;
    case "Identifier": {
      const binding = scope.getBinding(target.name);
      return !!binding && binding.kind !== "local";
    }
    case "MemberExpression":
      // Private elements throw the same errors in sloppy code
      return t.isPrivateName(target.property);
    case "ArrayPattern":
      return target.elements.every(
        element => !element || assignsDeclaredVariables(element, scope),
      );
    case "ObjectPattern":
      return target.properties.every(property =>
        assignsDeclaredVariables(
          property.type === "RestElement" ? property.argument : property.value,
          scope,
        ),
      );
    case "AssignmentPattern":
      return assignsDeclaredVariables(target.left, scope);
    case "RestElement":
      return assignsDeclaredVariables(target.argument, scope);
    default:
      return false;
  }
}

// Whether the node could behave differently in sloppy code, or "skip" when
// its descendants cannot.
function checkStrictMode(path: NodePath): boolean | "skip" {
  const { node } = path;
  switch (node.type) {
    case "ClassDeclaration":
    case "ClassExpression":
      return "skip";
    case "FunctionDeclaration":
    case "FunctionExpression":
      return hasUseStrict(node) ? "skip" : true;
    case "ObjectMethod":
      if (!hasUseStrict(node)) return true;
      // The computed key is not part of the strict method
      return node.computed && dependsOnStrictMode(path.get("key") as NodePath)
        ? true
        : "skip";
    case "ArrowFunctionExpression":
      return hasUseStrict(node) ? "skip" : false;
    case "AssignmentExpression":
    case "UpdateExpression":
    case "ForInStatement":
    case "ForOfStatement": {
      const target =
        node.type === "UpdateExpression" ? node.argument : node.left;
      return !assignsDeclaredVariables(target, path.scope);
    }
    case "UnaryExpression":
      return node.operator === "delete";
    case "CallExpression":
      return t.isIdentifier(node.callee, { name: "eval" });
    default:
      return false;
  }
}

function dependsOnStrictMode(path: NodePath): boolean {
  const result = checkStrictMode(path);
  if (result !== false) return result === true;
  let depends = false;
  path.traverse({
    enter(path) {
      const result = checkStrictMode(path);
      if (result === true) {
        depends = true;
        path.stop();
      } else if (result === "skip") {
        path.skip();
      }
    },
  });
  return depends;
}

// Whether the node has a yield, await or super of the enclosing function. An
// arrow function cannot yield or await for it, and its super cannot be
// compiled by @babel/plugin-transform-arrow-functions.
function usesEnclosingFunction(node: t.Node, inArrow = false): boolean {
  return t.traverseFast(node, node => {
    if (t.isFunction(node)) {
      // The computed key of a method belongs to the enclosing function
      if (
        (t.isMethod(node) &&
          node.computed &&
          usesEnclosingFunction(node.key, inArrow)) ||
        // An arrow function has the super of the enclosing function
        (t.isArrowFunctionExpression(node) &&
          [...node.params, node.body].some(node =>
            usesEnclosingFunction(node, true),
          ))
      ) {
        return t.traverseFast.stop;
      }
      return t.traverseFast.skip;
    }
    if (
      t.isSuper(node) ||
      (!inArrow && (t.isYieldExpression(node) || t.isAwaitExpression(node)))
    ) {
      return t.traverseFast.stop;
    }
  });
}

/**
 * Whether a class in sloppy code must be moved into a strict function, so
 * that the code moved out of its body stays strict: private methods become
 * functions, and static elements and computed keys are evaluated outside of
 * the class body.
 */
export function needsStrictFunction(
  path: NodePath<t.Class>,
  elements: NodePath<t.ClassBody["body"][number]>[],
): boolean {
  if (path.isInStrictMode()) return false;
  const { superClass } = path.node;
  if (superClass && usesEnclosingFunction(superClass)) return false;
  let needed = false;
  let hasExtractedKeys = false;
  for (const element of elements) {
    const { node } = element;
    if ("computed" in node && node.computed) {
      if (usesEnclosingFunction(node.key)) return false;
      hasExtractedKeys ||= isExtractedKey(
        element as NodePath<t.ClassProperty | t.ClassMethod>,
      );
      needed ||= dependsOnStrictMode(element.get("key") as NodePath);
    }
    if (element.isClassPrivateMethod()) {
      needed ||= !hasUseStrict(element.node);
    } else if (element.isStaticBlock()) {
      needed ||= dependsOnStrictMode(element);
    } else if (
      (element.isClassProperty() || element.isClassPrivateProperty()) &&
      element.node.static &&
      element.node.value
    ) {
      needed ||= dependsOnStrictMode(element.get("value") as NodePath);
    }
  }
  // The heritage moves out of the class with the keys
  if (hasExtractedKeys && isMovedHeritage(path)) {
    needed ||= dependsOnStrictMode(path.get("superClass") as NodePath);
  }
  return needed;
}

/**
 * Moves a class into a strict arrow function, so that the code moved out of
 * the class body can be inserted next to it and still be strict:
 *
 *   let C = (() => { "use strict"; class C {} return C; })();
 *   (() => { "use strict"; return class {}; })()
 *
 * Returns the path of the class in its new position.
 */
export function wrapInStrictFunction(
  path: NodePath<t.Class>,
  pure: boolean,
): NodePath<t.Class> {
  const { node } = path;
  // The declared binding keeps its identifier, and the class gets a copy
  const id = path.isClassDeclaration() ? node.id! : null;
  const binding = id && path.parentPath.scope.getBinding(id.name);
  if (id) node.id = t.cloneNode(id);

  const body = t.blockStatement(
    id
      ? [node as t.ClassDeclaration, t.returnStatement(t.cloneNode(id))]
      : [t.returnStatement(node as t.ClassExpression)],
    [t.directive(t.directiveLiteral("use strict"))],
  );
  const call = t.callExpression(t.arrowFunctionExpression([], body), []);
  if (pure) annotateAsPure(call);

  if (id) {
    const [wrapper] = path.replaceWith(
      t.variableDeclaration("let", [t.variableDeclarator(id, call)]),
    );
    if (binding) binding.path = wrapper.get("declarations.0");
    return wrapper.get(
      "declarations.0.init.callee.body.body.0",
    ) as NodePath<t.ClassDeclaration>;
  }
  const [wrapper] = path.replaceWith(call);
  return wrapper.get(
    "callee.body.body.0.argument",
  ) as NodePath<t.ClassExpression>;
}
