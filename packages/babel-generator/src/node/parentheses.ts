import { isStatement } from "@babel/types";
import type * as t from "@babel/types";
import * as charCodes from "charcodes";

import { TokenContext } from "./index.ts";
import { generatorInfos } from "../nodes.ts";

// Whether `node` is an optional chain, possibly wrapped in `!` or type
// arguments. When such a node is followed by a non-optional call, member access
// or template, it must be parenthesized so that the chain ends before them:
// `(a?.b!).c` is not the same as `a?.b!.c`.
function isWrappedOptionalChain(node: t.Node): boolean {
  let current: t.Node = node;
  while (true) {
    switch (current.type) {
      case "OptionalCallExpression":
      case "OptionalMemberExpression":
        return true;
      case "TSInstantiationExpression":
        // Inside `!`, it is already wrapped in its own parentheses: `(a?.b<c>)!`
        if (current !== node) return false;
        current = current.expression;
        break;
      case "TSNonNullExpression":
        current = current.expression;
        break;
      default:
        return false;
    }
  }
}

export function newCalleeNeedsParens(node: t.Node): boolean {
  let current: t.Node = node;
  while (true) {
    switch (current.type) {
      case "CallExpression":
      case "ImportExpression":
      case "OptionalCallExpression":
      case "OptionalMemberExpression":
        return true;
      case "MemberExpression":
        current = current.object;
        if (isWrappedOptionalChain(current)) return false;
        break;
      case "TaggedTemplateExpression":
        current = current.tag;
        if (isWrappedOptionalChain(current)) return false;
        break;
      case "TSInstantiationExpression":
      case "TSNonNullExpression":
        current = current.expression;
        break;
      default:
        return false;
    }
  }
}

function isDecoratorMemberExpression(node: t.Node): boolean {
  switch (node.type) {
    case "Identifier":
      return true;
    case "MemberExpression":
      return (
        !node.computed &&
        node.property.type === "Identifier" &&
        isDecoratorMemberExpression(node.object)
      );
    default:
      return false;
  }
}

export function decoratorNeedsParens(node: t.Node): boolean {
  return (
    !isDecoratorMemberExpression(node) &&
    !(
      node.type === "CallExpression" && isDecoratorMemberExpression(node.callee)
    ) &&
    node.type !== "ParenthesizedExpression"
  );
}

// Whether `child` is printed in parentheses inside `parent`.
function printsParens(child: t.Node, parent: t.Node): boolean {
  const needsParens = generatorInfos[child.type]?.needsParens;
  return (
    needsParens != null &&
    !!needsParens(child, parent, generatorInfos[parent.type]!.id)
  );
}

// Whether `operator` printed right after an expression ending with type
// arguments would be misparsed: `f<T> > x` and `f<T> >> x` are not valid
// instantiation expressions, `+`, `-` and `%` can start an expression so
// `f<T> + x` is parsed as `(f < T) > +x`, and with JSX any operator starting
// with `<` after `>` starts a JSX element.
function isAmbiguousAfterTypeArguments(operator: string): boolean {
  switch (operator) {
    case "<":
    case "<=":
    case "<<":
    case ">":
    case ">>":
    case ">>>":
    case "+":
    case "-":
    case "%":
      return true;
  }
  return false;
}

// Whether `operator` printed right after `node` would be misparsed: after a JSX
// element `<` starts another JSX element (`(<a />) < b`), after a type any
// operator starting with `<` starts type arguments (`(a as B) <= c`), and after
// an instantiation expression see isAmbiguousAfterTypeArguments.
function endsBeforeOperatorAmbiguously(
  node: t.Node,
  operator: string,
): boolean {
  // All the ambiguous operators are ambiguous after type arguments
  if (!isAmbiguousAfterTypeArguments(operator)) return false;
  let parent: t.Node | null = null;
  let current: t.Node = node;
  while (true) {
    let next: t.Node | undefined;
    let result = false;
    switch (current.type) {
      case "JSXElement":
      case "JSXFragment":
        result = operator === "<";
        break;
      case "TSAsExpression":
      case "TSSatisfiesExpression":
        result = operator.charCodeAt(0) === charCodes.lessThan;
        break;
      case "TSInstantiationExpression":
        result = true;
        break;
      case "BinaryExpression":
      case "LogicalExpression":
        next = current.right;
        break;
      case "UnaryExpression":
      case "AwaitExpression":
        next = current.argument;
        break;
      case "TSTypeAssertion":
        next = current.expression;
        break;
      default:
        return false;
    }
    // A parenthesized operand ends with `)`
    if (parent !== null && printsParens(current, parent)) return false;
    if (next === undefined) return result;
    parent = current;
    current = next;
  }
}

const PRECEDENCE = new Map([
  ["||", 0],
  ["??", 1],
  ["&&", 2],
  ["|", 3],
  ["^", 4],
  ["&", 5],
  ["==", 6],
  ["===", 6],
  ["!=", 6],
  ["!==", 6],
  ["<", 7],
  [">", 7],
  ["<=", 7],
  [">=", 7],
  ["in", 7],
  ["instanceof", 7],
  [">>", 8],
  ["<<", 8],
  [">>>", 8],
  ["+", 9],
  ["-", 9],
  ["*", 10],
  ["/", 10],
  ["%", 10],
  ["**", 11],
]);

function isTSTypeExpression(nodeId: number) {
  return (
    nodeId === __node("TSAsExpression") ||
    nodeId === __node("TSSatisfiesExpression") ||
    nodeId === __node("TSTypeAssertion")
  );
}

const isClassExtendsClause = (
  node: t.Node,
  parent: any,
  parentId: number,
): parent is t.Class | t.StructDeclaration => {
  return (
    (parentId === __node("ClassDeclaration") ||
      parentId === __node("ClassExpression") ||
      parentId === __node("StructDeclaration")) &&
    parent.superClass === node
  );
};

export const hasPostfixPart = (node: t.Node, parent: any, parentId: number) => {
  switch (parentId) {
    case __node("MemberExpression"):
    case __node("OptionalMemberExpression"):
      return parent.object === node;
    case __node("CallExpression"):
    case __node("OptionalCallExpression"):
    case __node("NewExpression"):
      return parent.callee === node;
    case __node("TaggedTemplateExpression"):
      return parent.tag === node;
    case __node("TSNonNullExpression"):
      return true;
    case __node("TSInstantiationExpression"):
      return parent.expression === node;
  }

  return false;
};

export function NullableTypeAnnotation(
  node: t.NullableTypeAnnotation,
  parent: any,
  parentId: number,
): boolean {
  return parentId === __node("ArrayTypeAnnotation");
}

export function FunctionTypeAnnotation(
  node: t.FunctionTypeAnnotation,
  parent: any,
  parentId: number,
  tokenContext: number,
): boolean {
  return (
    // (() => A) | (() => B)
    parentId === __node("UnionTypeAnnotation") ||
    // (() => A) & (() => B)
    parentId === __node("IntersectionTypeAnnotation") ||
    // (() => A)[]
    parentId === __node("ArrayTypeAnnotation") ||
    (tokenContext & TokenContext.arrowFlowReturnType) > 0
  );
}

export function UpdateExpression(
  node: t.UpdateExpression,
  parent: any,
  parentId: number,
): boolean {
  return (
    hasPostfixPart(node, parent, parentId) ||
    isClassExtendsClause(node, parent, parentId)
  );
}

function needsParenBeforeExpressionBrace(tokenContext: number) {
  return (
    (tokenContext &
      (TokenContext.expressionStatement | TokenContext.arrowBody)) >
    0
  );
}

export function ModuleExpression(
  node: t.ModuleExpression,
  parent: t.Node,
  parentId: number,
  tokenContext: number,
): boolean {
  // `class A extends module {} {}` has an identifier as its superclass
  return (tokenContext & TokenContext.classHeritage) > 0;
}

export function ObjectExpression(
  node: t.ObjectExpression,
  parent: any,
  parentId: number,
  tokenContext: number,
): boolean {
  return needsParenBeforeExpressionBrace(tokenContext);
}

export function DoExpression(
  node: t.DoExpression,
  parent: any,
  parentId: number,
  tokenContext: number,
): boolean {
  // `async do` can start an expression statement
  return (tokenContext & TokenContext.expressionStatement) > 0 && !node.async;
}

const enum BinaryLikeType {
  Binary = 0,
  Logical = 1,
  TypeScript = 2,
}

function BinaryLike(
  node: t.Binary | t.TSAsExpression | t.TSSatisfiesExpression,
  parent: any,
  parentId: number,
  nodeType: BinaryLikeType,
): boolean {
  let parentPos: number | undefined;
  switch (parentId) {
    case __node("BinaryExpression"):
    case __node("LogicalExpression"):
      parentPos = PRECEDENCE.get(parent.operator);
      if (parentPos === undefined) return false;
      break;
    case __node("TSAsExpression"):
    case __node("TSSatisfiesExpression"):
      parentPos = 7; /* in */
      break;
    case __node("UnaryExpression"):
    case __node("SpreadElement"):
    case __node("AwaitExpression"):
    case __node("TSTypeAssertion"):
    case __node("TSNonNullExpression"):
      return true;
    case __node("MemberExpression"):
    case __node("OptionalMemberExpression"):
      return parent.object === node;
    case __node("CallExpression"):
    case __node("OptionalCallExpression"):
    case __node("NewExpression"):
      return parent.callee === node;
    case __node("TaggedTemplateExpression"):
      return parent.tag === node;
    case __node("TSInstantiationExpression"):
      return parent.expression === node;
    case __node("ClassDeclaration"):
    case __node("ClassExpression"):
    case __node("StructDeclaration"):
      return parent.superClass === node;
    default:
      return false;
  }

  const nodePos =
    nodeType === BinaryLikeType.TypeScript
      ? 7 /* in */
      : PRECEDENCE.get((node as t.Binary).operator)!;
  if (parentPos > nodePos) return true;
  if (
    parentPos === nodePos &&
    parentId === __node("BinaryExpression") &&
    (nodePos === 11 /* ** */ ? parent.left === node : parent.right === node)
  ) {
    return true;
  }
  if (
    nodeType === BinaryLikeType.Logical &&
    parentId === __node("LogicalExpression") &&
    // 1: ??
    ((nodePos === 1 && parentPos !== 1) || (parentPos === 1 && nodePos !== 1))
  ) {
    return true;
  }
  return (
    nodeType !== BinaryLikeType.TypeScript &&
    parentId === __node("BinaryExpression") &&
    parent.left === node &&
    endsBeforeOperatorAmbiguously(node, parent.operator)
  );
}

export function UnionTypeAnnotation(
  node: t.UnionTypeAnnotation | t.IntersectionTypeAnnotation,
  parent: any,
  parentId: number,
): boolean {
  switch (parentId) {
    case __node("ArrayTypeAnnotation"):
    case __node("NullableTypeAnnotation"):
    case __node("IntersectionTypeAnnotation"):
    case __node("UnionTypeAnnotation"):
      return true;
  }
  return false;
}

export { UnionTypeAnnotation as IntersectionTypeAnnotation };

export function OptionalIndexedAccessType(
  node: t.OptionalIndexedAccessType,
  parent: any,
  parentId: number,
): boolean {
  return parentId === __node("IndexedAccessType") && parent.objectType === node;
}

export function TSAsExpression(
  node: t.TSAsExpression | t.TSSatisfiesExpression,
  parent: any,
  parentId: number,
): boolean {
  if (
    parentId === __node("UpdateExpression") ||
    ((parentId === __node("AssignmentExpression") ||
      parentId === __node("AssignmentPattern")) &&
      parent.left === node)
  ) {
    return true;
  }
  if (
    parentId === __node("BinaryExpression") &&
    node === parent.left &&
    (parent.operator === "|" ||
      parent.operator === "&" ||
      parent.operator.charCodeAt(0) === charCodes.lessThan)
  ) {
    return true;
  }
  return BinaryLike(node, parent, parentId, BinaryLikeType.TypeScript);
}

export { TSAsExpression as TSSatisfiesExpression };

export function TSTypeAssertion(
  node: t.TSTypeAssertion,
  parent: any,
  parentId: number,
): boolean {
  return (
    parentId === __node("UpdateExpression") ||
    ((parentId === __node("AssignmentExpression") ||
      parentId === __node("AssignmentPattern")) &&
      parent.left === node) ||
    UnaryLike(node, parent, parentId)
  );
}

export function TSConditionalType(
  node: t.TSConditionalType,
  parent: any,
  parentId: number,
): boolean {
  switch (parentId) {
    case __node("TSArrayType"):
    case __node("TSOptionalType"):
    case __node("TSTypeOperator"):
    // for `infer K extends (L extends M ? M : ...)`
    // fallthrough
    case __node("TSTypeParameter"):
    case __node("TSIntersectionType"):
    case __node("TSUnionType"):
      return true;
    case __node("TSIndexedAccessType"):
      return parent.objectType === node;
    case __node("TSConditionalType"):
      return parent.checkType === node || parent.extendsType === node;
  }
  return false;
}

export function TSUnionType(
  node: t.TSUnionType | t.TSFunctionType,
  parent: any,
  parentId: number,
): boolean {
  switch (parentId) {
    case __node("TSIntersectionType"):
    case __node("TSTypeOperator"):
    case __node("TSArrayType"):
    case __node("TSOptionalType"):
      return true;
    case __node("TSIndexedAccessType"):
      return parent.objectType === node;
    case __node("TSUnionType"):
      // A single-member union is printed with its leading `|`, which would
      // merge with the parent: `A | (| B)` must not become `A | | B`
      return node.type === "TSUnionType" && node.types.length === 1;
  }
  return false;
}

export function TSIntersectionType(
  node: t.TSIntersectionType,
  parent: any,
  parentId: number,
): boolean {
  return (
    parentId === __node("TSTypeOperator") ||
    TSTypeOperator(node, parent, parentId) ||
    // `A & (& B)` must not become `A & & B`
    (parentId === __node("TSIntersectionType") && node.types.length === 1)
  );
}

export function TSInferType(
  node: t.TSInferType,
  parent: any,
  parentId: number,
): boolean {
  if (TSTypeOperator(node, parent, parentId)) {
    return true;
  }
  if (
    (parentId === __node("TSIntersectionType") ||
      parentId === __node("TSUnionType")) &&
    node.typeParameter.constraint != null
  ) {
    return true;
  }
  return false;
}

export function TSTypeOperator(
  node: t.TSTypeOperator | t.TSUnionType | t.TSIntersectionType | t.TSInferType,
  parent: any,
  parentId: number,
): boolean {
  switch (parentId) {
    case __node("TSArrayType"):
    case __node("TSOptionalType"):
      return true;
    case __node("TSIndexedAccessType"):
      if (parent.objectType === node) {
        return true;
      }
  }
  return false;
}

export function TSInstantiationExpression(
  node: t.TSInstantiationExpression,
  parent: any,
  parentId: number,
) {
  switch (parentId) {
    // `f<T><U>()` is not parsed as `(f<T>)<U>()`. Without type arguments on
    // the parent, `(f<T>)()` is printed as `f<T>()`, which has the same
    // runtime semantics.
    case __node("CallExpression"):
      return (
        parent.callee === node &&
        (parent.typeArguments != null || isWrappedOptionalChain(node))
      );
    case __node("OptionalCallExpression"):
    case __node("NewExpression"):
      return parent.callee === node && parent.typeArguments != null;
    case __node("TaggedTemplateExpression"):
      return (
        parent.tag === node &&
        (parent.typeArguments != null || isWrappedOptionalChain(node))
      );
    case __node("TSInstantiationExpression"):
      return parent.typeArguments != null;
    case __node("MemberExpression"):
    case __node("OptionalMemberExpression"):
      // `a<b>.c` is invalid, and `a<b>[0]` is parsed as a comparison
      return parent.object === node;
    case __node("TSNonNullExpression"):
      // `a<b>!` is invalid
      return true;
    case __node("BinaryExpression"):
      return (
        parent.left === node && isAmbiguousAfterTypeArguments(parent.operator)
      );
  }

  return false;
}

export function TSNonNullExpression(
  node: t.TSNonNullExpression,
  parent: any,
  parentId: number,
): boolean {
  return (
    OptionalCallExpression(node, parent, parentId) &&
    isWrappedOptionalChain(node)
  );
}

export function OptionalCallExpression(
  node: t.Node,
  parent: any,
  parentId: number,
): boolean {
  switch (parentId) {
    case __node("MemberExpression"):
      return parent.object === node;
    case __node("CallExpression"):
      return parent.callee === node;
    case __node("TaggedTemplateExpression"):
      return parent.tag === node;
  }
  return false;
}

export { OptionalCallExpression as OptionalMemberExpression };

export function JSXElement(
  node: t.JSXElement | t.JSXFragment,
  parent: any,
  parentId: number,
): boolean {
  return (
    parentId === __node("BinaryExpression") &&
    parent.left === node &&
    parent.operator === "<"
  );
}

export { JSXElement as JSXFragment };

export function TSFunctionType(
  node: t.TSFunctionType,
  parent: any,
  parentId: number,
): boolean {
  if (TSUnionType(node, parent, parentId)) return true;

  return (
    parentId === __node("TSUnionType") ||
    (parentId === __node("TSConditionalType") &&
      (parent.checkType === node || parent.extendsType === node))
  );
}

export { TSFunctionType as TSConstructorType };

export function BinaryExpression(
  node: t.BinaryExpression,
  parent: any,
  parentId: number,
  tokenContext: number,
): boolean {
  if (BinaryLike(node, parent, parentId, BinaryLikeType.Binary)) return true;

  // for ((1 in []);;);
  // for (var x = (1 in []) in 2);
  return (
    (tokenContext & TokenContext.forInOrInitHeadAccumulate) > 0 &&
    node.operator === "in"
  );
}

export function LogicalExpression(
  node: t.LogicalExpression,
  parent: any,
  parentId: number,
): boolean {
  return BinaryLike(node, parent, parentId, BinaryLikeType.Logical);
}

export function SequenceExpression(
  node: t.SequenceExpression,
  parent: any,
  parentId: number,
): boolean {
  if (
    parentId === __node("SequenceExpression") ||
    parentId === __node("ParenthesizedExpression") ||
    (parentId === __node("MemberExpression") && parent.property === node) ||
    (parentId === __node("OptionalMemberExpression") &&
      parent.property === node) ||
    parentId === __node("TemplateLiteral")
  ) {
    return false;
  }
  if (
    parentId === __node("ClassDeclaration") ||
    parentId === __node("StructDeclaration")
  ) {
    return true;
  }
  if (parentId === __node("ForOfStatement")) {
    return parent.right === node;
  }
  if (parentId === __node("ExportDefaultDeclaration")) {
    return true;
  }

  return !isStatement(parent);
}

export function YieldExpression(
  node: t.YieldExpression | t.AwaitExpression,
  parent: any,
  parentId: number,
): boolean {
  return (
    parentId === __node("BinaryExpression") ||
    parentId === __node("LogicalExpression") ||
    parentId === __node("UnaryExpression") ||
    parentId === __node("SpreadElement") ||
    hasPostfixPart(node, parent, parentId) ||
    (parentId === __node("AwaitExpression") &&
      node.type === "YieldExpression") ||
    (parentId === __node("ConditionalExpression") && node === parent.test) ||
    isClassExtendsClause(node, parent, parentId) ||
    isTSTypeExpression(parentId)
  );
}

export function AwaitExpression(
  node: t.AwaitExpression,
  parent: any,
  parentId: number,
): boolean {
  // The argument-less `await` of F# pipelines (`x |> await`) is only valid
  // as the pipeline body, and cannot be parenthesized
  if (!node.argument) return false;
  return YieldExpression(node, parent, parentId);
}

export function ClassExpression(
  node: t.ClassExpression | t.FunctionExpression,
  parent: any,
  parentId: number,
  tokenContext: number,
): boolean {
  return (
    (tokenContext &
      (TokenContext.expressionStatement | TokenContext.exportDefault)) >
    0
  );
}

export { ClassExpression as FunctionExpression };

function UnaryLike(
  node:
    | t.UnaryLike
    | t.TSTypeAssertion
    | t.ArrowFunctionExpression
    | t.ConditionalExpression
    | t.AssignmentExpression,
  parent: any,
  parentId: number,
): boolean {
  return (
    hasPostfixPart(node, parent, parentId) ||
    (parentId === __node("BinaryExpression") &&
      parent.left === node &&
      (parent.operator === "**" ||
        endsBeforeOperatorAmbiguously(node, parent.operator))) ||
    isClassExtendsClause(node, parent, parentId)
  );
}

export function UnaryExpression(
  node: t.UnaryExpression,
  parent: any,
  parentId: number,
  tokenContext: number,
): boolean {
  return (
    // `(throw a);` is not a throw statement
    (node.operator === "throw" &&
      (tokenContext & TokenContext.expressionStatement) > 0) ||
    UnaryLike(node, parent, parentId)
  );
}

export { UnaryLike as SpreadElement };

export function ConditionalExpression(
  node:
    | t.ConditionalExpression
    | t.ArrowFunctionExpression
    | t.AssignmentExpression,
  parent: any,
  parentId: number,
): boolean {
  switch (parentId) {
    case __node("UnaryExpression"):
    case __node("SpreadElement"):
    case __node("BinaryExpression"):
    case __node("LogicalExpression"):
    case __node("AwaitExpression"):
      return true;
    case __node("ConditionalExpression"):
      if (parent.test === node) return true;
  }

  return isTSTypeExpression(parentId) || UnaryLike(node, parent, parentId);
}

// Whether `node` may be printed ending with a parenthesized group that, when
// followed by `: T =>`, the flow and typescript plugins read as the head of an
// arrow function with a return type, such as `(x: T)` or `(x, y)`.
// It follows the positions where an arrow function can start: arrow bodies,
// assignment right-hand sides, yield arguments and conditional alternates.
// A ParenthesizedExpression is printed with the same parentheses as the
// source, so it is left alone. `async(x)` is left alone too: the flow plugin
// rejects `async(x) : T` whatever follows, so parentheses around the arrow
// would not help.
function mayEndWithArrowHead(node: t.Node): boolean {
  while (true) {
    if (
      node.extra?.parenthesized &&
      node.leadingComments?.[0]?.type === "CommentBlock"
    ) {
      // Printed in parentheses to keep the comment inside: `(/* c */ x)`
      return true;
    }
    switch (node.type) {
      case "TypeCastExpression":
      case "SequenceExpression":
        return true;
      case "TSTypeAssertion":
        // `<T>(x, y)`, unless the parentheses are a ParenthesizedExpression
        return node.expression.type !== "ParenthesizedExpression";
      case "ArrowFunctionExpression": {
        const { body } = node;
        if (
          body.type === "ObjectExpression" ||
          (body.type === "AssignmentExpression" &&
            body.left.type === "ObjectPattern")
        ) {
          // Printed in parentheses: `() => ({ x })`
          return true;
        }
        if (body.type === "BlockStatement") return false;
        node = body;
        break;
      }
      case "AssignmentExpression":
        node = node.right;
        break;
      case "YieldExpression":
        if (!node.argument) return false;
        // A comment with a newline, or `retainLines` with the argument on a
        // later line, puts the argument in parentheses
        if (
          node.argument.leadingComments?.length ||
          (node.loc &&
            node.argument.loc &&
            node.argument.loc.start.line > node.loc.start.line)
        ) {
          return true;
        }
        node = node.argument;
        break;
      case "ConditionalExpression":
        node = node.alternate;
        break;
      default:
        return false;
    }
  }
}

export function ArrowFunctionExpression(
  node: t.ArrowFunctionExpression,
  parent: any,
  parentId: number,
): boolean {
  // When a `:` follows the conditional, as in `(a ? (x: T) : U => v : W)` or
  // in a `case` test, `(x: T) : U => v` is read as an arrow function.
  if (
    parentId === __node("ConditionalExpression") &&
    parent.alternate === node &&
    mayEndWithArrowHead(parent.consequent)
  ) {
    return true;
  }
  return ConditionalExpression(node, parent, parentId);
}

export function AssignmentExpression(
  node: t.AssignmentExpression,
  parent: any,
  parentId: number,
  tokenContext: number,
): boolean {
  if (
    needsParenBeforeExpressionBrace(tokenContext) &&
    node.left.type === "ObjectPattern"
  ) {
    return true;
  }
  return ConditionalExpression(node, parent, parentId);
}

export function Identifier(
  node: t.Identifier,
  parent: any,
  parentId: number,
  tokenContext: number,
  getRawIdentifier: (node: t.Identifier) => string,
): boolean {
  let needs = false;
  if (
    tokenContext &
    (TokenContext.forOfHead |
      TokenContext.expressionStatement |
      TokenContext.forInitHead |
      TokenContext.forInHead)
  ) {
    // Non-strict code allows the identifier `let`, but it cannot occur as-is in
    // certain contexts to avoid ambiguity with contextual keyword `let`.
    if (node.name === "let") {
      if (tokenContext & TokenContext.forOfHead) {
        needs = true;
      } else if (
        // Some contexts only forbid `let [`, so check if the next token would
        // be the left bracket of a computed member expression.
        (parentId === __node("MemberExpression") ||
          (parentId === __node("OptionalMemberExpression") &&
            !parent.optional)) &&
        parent.computed &&
        parent.object === node
      ) {
        needs = true;
      }
    }
  }

  if (!needs) {
    switch (parentId) {
      case __node("AssignmentExpression"):
        // 13.15.2 AssignmentExpression RS: Evaluation
        // (fn) = function () {};
        if (node.extra?.parenthesized && parent.left === node) {
          const rightType = parent.right.type;
          if (
            (rightType === "FunctionExpression" ||
              rightType === "ClassExpression") &&
            parent.right.id == null
          ) {
            return true;
          }
        }
        return false;

      case __node("ExportDefaultDeclaration"):
        // With the `exportDefaultFrom` proposal, `export default from;` is
        // ambiguous with `export default from "mod";`, so it is a syntax error
        needs = node.name === "from";
        break;

      case __node("ForOfStatement"):
        // ECMAScript specifically forbids a for-of loop from starting with the
        // token sequence `for (async of`, because it would be ambiguous with
        // `for (async of => {};;)`, so we need to add extra parentheses.
        needs = parent.left === node && node.name === "async" && !parent.await;
        break;

      default:
        return false;
    }
  }

  return needs && (!getRawIdentifier || getRawIdentifier(node) === node.name);
}
