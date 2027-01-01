import { template, types as t } from "@babel/core";
import type { File, NodePath, Scope, Visitor } from "@babel/core";
import { visitors } from "@babel/traverse";
import globalsBrowserUpper from "@babel/helper-globals/data/browser-upper.json" with { type: "json" };
import {
  skipTransparentExprWrapperNodes,
  walkUpTransparentExprWrappers,
} from "@babel/helper-skip-transparent-expression-wrappers";

const findBareSupers = visitors.environmentVisitor<
  NodePath<t.CallExpression>[]
>({
  Super(path) {
    const { node, parentPath } = path;
    if (parentPath.isCallExpression({ callee: node })) {
      this.push(parentPath);
    }
  },
});

const referenceVisitor: Visitor<{ scope: Scope }> = {
  "TSTypeAnnotation|TypeAnnotation"(path) {
    path.skip();
  },

  ReferencedIdentifier(path, { scope }) {
    if (scope.hasOwnBinding(path.node.name)) {
      scope.rename(path.node.name);
      path.skip();
    }
  },
};

type HandleClassTDZState = {
  classBinding: Scope.Binding | null | undefined;
  file: File;
};

function handleClassTDZ(
  path: NodePath<t.Identifier>,
  state: HandleClassTDZState,
) {
  if (
    state.classBinding &&
    state.classBinding === path.scope.getBinding(path.node.name)
  ) {
    const classNameTDZError = state.file.addHelper("classNameTDZError");
    const throwNode = t.callExpression(classNameTDZError, [
      t.stringLiteral(path.node.name),
    ]);

    path.replaceWith(t.sequenceExpression([throwNode, path.node]));
    path.skip();
  }
}

const classFieldDefinitionEvaluationTDZVisitor: Visitor<HandleClassTDZState> = {
  ReferencedIdentifier: handleClassTDZ as (
    path: NodePath<t.Identifier | t.JSXIdentifier>,
  ) => void,
  "TSTypeAnnotation|TypeAnnotation"(path) {
    path.skip();
  },
};

interface RenamerState {
  scope: Scope;
}

// A class in a loop body declares its private names and class references with
// `let` in the returned scope, so that each iteration gets its own, like the
// class itself. It is the scope of the closest block around the class in the
// loop body (switch cases, catch parameters and nested loop heads are not
// blocks). Returns undefined outside of loop bodies, where `var` is used.
// `reevaluated` is true in the parts of nested loop heads evaluated on each of
// their iterations: the variables are assigned each time, but shared by those
// iterations.
export function getLoopBodyScope(
  path: NodePath<t.Class>,
): { scope: Scope; reevaluated: boolean } | undefined {
  let block: NodePath | undefined;
  let reevaluated = false;
  // Whether the class is in the key of `child`
  let inMemberKey = false;
  for (
    let child: NodePath = path, parent: NodePath | null = path.parentPath;
    parent;
    child = parent, parent = parent.parentPath
  ) {
    if (parent.isLoop()) {
      if (child.key === "body") {
        // Without a block body, Scope#push adds one to the loop
        return { scope: (block ?? parent).scope, reevaluated };
      }
      if (
        !(parent.isForStatement() && child.key === "init") &&
        !(parent.isForXStatement() && child.key === "right")
      ) {
        reevaluated = true;
      }
    }
    if (
      // The computed keys of methods and class members are evaluated in the
      // enclosing scope
      (parent.isFunction() && child.key !== "key") ||
      parent.isProgram() ||
      parent.isStaticBlock() ||
      (parent.isClassBody() && !inMemberKey)
    ) {
      return undefined;
    }
    inMemberKey = child.key === "key";
    if (!block && parent.isBlockStatement()) block = parent;
  }
  return undefined;
}

export function injectInitialization(
  path: NodePath<t.Class>,
  constructor: NodePath<t.ClassMethod> | undefined,
  nodes: t.ExpressionStatement[],
  renamer?: (visitor: Visitor<RenamerState>, state: RenamerState) => void,
  lastReturnsThis?: boolean,
) {
  if (!nodes.length) return;

  const isDerived = !!path.node.superClass;

  if (!constructor) {
    const newConstructor = t.classMethod(
      "constructor",
      t.identifier("constructor"),
      [],
      t.blockStatement([]),
    );

    if (isDerived) {
      newConstructor.params = [t.restElement(t.identifier("args"))];
      newConstructor.body.body.push(template.statement.ast`super(...args)`);
    }

    [constructor] = path.get("body").unshiftContainer("body", newConstructor);
  }

  if (renamer) {
    renamer(referenceVisitor, { scope: constructor.scope });
  }

  if (isDerived) {
    const bareSupers: NodePath<t.CallExpression>[] = [];
    constructor.traverse(findBareSupers, bareSupers);
    let isFirst = true;
    for (const bareSuper of bareSupers) {
      if (isFirst) {
        isFirst = false;
      } else {
        nodes = nodes.map(n => t.cloneNode(n));
      }
      const outerPath = walkUpTransparentExprWrappers(bareSuper);
      if (!outerPath.parentPath.isExpressionStatement()) {
        const allNodes: t.Expression[] = [
          bareSuper.node,
          ...nodes.map(n => t.toExpression(n)),
        ];
        if (!lastReturnsThis) allNodes.push(t.thisExpression());
        bareSuper.replaceWith(t.sequenceExpression(allNodes));
      } else {
        outerPath.insertAfter(nodes);
      }
    }
  } else {
    constructor.get("body").unshiftContainer("body", nodes);
  }
}

type ComputedKeyAssignmentExpression = t.AssignmentExpression & {
  left: t.Identifier;
};

/**
 * Try to memoise a computed key.
 * It returns undefined when the computed key is an uid reference, otherwise
 * an assignment expression `memoiserId = computed key`
 * @export
 * @param {t.Expression} keyNode Computed key
 * @param {Scope} scope The scope where memoiser id should be registered
 * @param {string} hint The memoiser id hint
 * @param {"let" | "var"} kind The kind of the memoiser id declaration
 * @returns {(ComputedKeyAssignmentExpression | undefined)}
 */
export function memoiseComputedKey(
  keyNode: t.Expression,
  scope: Scope,
  hint: string,
  kind: "let" | "var" = "let",
): ComputedKeyAssignmentExpression | undefined {
  const isUidReference = t.isIdentifier(keyNode) && scope.hasUid(keyNode.name);
  if (isUidReference) {
    return;
  }
  const isMemoiseAssignment =
    t.isAssignmentExpression(keyNode, { operator: "=" }) &&
    t.isIdentifier(keyNode.left) &&
    scope.hasUid(keyNode.left.name);
  if (isMemoiseAssignment) {
    return t.cloneNode(keyNode as ComputedKeyAssignmentExpression);
  } else {
    const ident = t.identifier(hint);
    // Declaring in the same block scope
    // Ref: https://github.com/babel/babel/pull/10029/files#diff-fbbdd83e7a9c998721c1484529c2ce92
    scope.push({
      id: ident,
      kind,
    });
    return t.assignmentExpression(
      "=",
      t.cloneNode(ident),
      keyNode,
    ) as ComputedKeyAssignmentExpression;
  }
}

// Heritages that are Babel helpers, which are assumed never to change
export const helperHeritages = new WeakSet<t.Node>();

// Whether extractComputedKeys moves the computed key out of the class body
export function isExtractedKey(
  path: NodePath<t.ClassProperty | t.ClassMethod>,
): boolean {
  return !path.get("key").isConstantExpression();
}

// Browser builtins, unknown to `scope.isStatic`
const browserClasses = new Set(globalsBrowserUpper);

// Whether the heritage runs no code and keeps its value: evaluating it after
// the keys cannot be observed. Builtins are assumed never to change.
function isStaticHeritage(node: t.Expression, scope: Scope): boolean {
  if (helperHeritages.has(node)) return true;
  node = skipTransparentExprWrapperNodes(node);
  return (
    (t.isIdentifier(node) &&
      browserClasses.has(node.name) &&
      !scope.getBinding(node.name)) ||
    scope.isStatic(node) ||
    scope.isPure(node, /* constantsOnly */ true)
  );
}

// Whether the heritage is moved before the computed keys moved out of the
// class. One that refers to the class name stays: outside of the class, the
// name can be missing or reassigned.
export function isMovedHeritage(path: NodePath<t.Class>): boolean {
  const { superClass, id } = path.node;
  const { scope } = path;
  return (
    !!superClass &&
    !isStaticHeritage(superClass, scope) &&
    !(id && scope.getBinding(id.name))?.referencePaths.some(ref =>
      ref.find(p => p.node === superClass),
    )
  );
}

export function extractComputedKeys(
  path: NodePath<t.Class>,
  computedPaths: NodePath<t.ClassProperty | t.ClassMethod>[],
  file: File,
  loopScope: Scope | undefined,
) {
  const { scope } = path;
  const declarations: t.ExpressionStatement[] = [];
  const state = {
    classBinding: path.node.id && scope.getBinding(path.node.id.name),
    file,
  };
  // Like the private names: `let` in a loop body, `var` elsewhere
  const memoise = (node: t.Expression) =>
    memoiseComputedKey(
      node,
      loopScope ?? scope,
      scope.generateUidBasedOnNode(node),
      loopScope ? "let" : "var",
    );
  for (const computedPath of computedPaths) {
    const computedKey = computedPath.get("key");
    if (computedKey.isReferencedIdentifier()) {
      handleClassTDZ(computedKey, state);
    } else {
      computedKey.traverse(classFieldDefinitionEvaluationTDZVisitor, state);
    }

    const computedNode = computedPath.node;
    // Make sure computed property names are only evaluated once (upon class definition)
    // and in the right order in combination with static properties
    if (isExtractedKey(computedPath)) {
      const assignment = memoise(computedKey.node);
      if (assignment) {
        declarations.push(t.expressionStatement(assignment));
        computedNode.key = t.cloneNode(assignment.left);
      }
    }
  }

  // The heritage is evaluated before the keys
  if (declarations.length > 0 && isMovedHeritage(path)) {
    const assignment = memoise(path.node.superClass!);
    if (assignment) {
      declarations.unshift(t.expressionStatement(assignment));
      path.node.superClass = t.cloneNode(assignment.left);
    }
  }

  return declarations;
}

function registerAssignment(path: NodePath<t.AssignmentExpression>) {
  for (const name of Object.keys(t.getAssignmentIdentifiers(path.node))) {
    const binding = path.scope.getBinding(name);
    if (
      binding &&
      !binding.constantViolations.some(v => v.node === path.node)
    ) {
      binding.reassign(path);
    }
  }
}

const registerAssignmentsVisitor: Visitor = {
  // Nested scopes are crawled when they are first visited
  Scope(path) {
    path.skip();
  },
  AssignmentExpression(path) {
    registerAssignment(path);
  },
};

/**
 * Register the declarations and the assignments of nodes inserted in a scope
 * that has already been crawled.
 */
export function registerInsertedNodes(paths: NodePath[]) {
  for (const path of paths) {
    if (
      path.isVariableDeclaration() ||
      path.isFunctionDeclaration() ||
      path.isClassDeclaration()
    ) {
      const scope = path.parentPath.scope;
      (path.isVariableDeclaration({ kind: "var" })
        ? (scope.getFunctionParent() ?? scope.getProgramParent())
        : scope.getBlockParent()
      ).registerDeclaration(path);
    } else if (path.isAssignmentExpression()) {
      registerAssignment(path);
    }
    if (!path.isScope()) path.traverse(registerAssignmentsVisitor);
  }
}
