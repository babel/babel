import * as parens from "./parentheses.ts";
import { VISITOR_KEYS, isExpression, isFlowType, isTSType } from "@babel/types";
import type * as t from "@babel/types";

import { generatorInfos } from "../nodes.ts";

export const enum TokenContext {
  normal = 0,
  expressionStatement = 1 << 0,
  arrowBody = 1 << 1,
  exportDefault = 1 << 2,
  arrowFlowReturnType = 1 << 3,
  forInitHead = 1 << 4,
  forInHead = 1 << 5,
  forOfHead = 1 << 6,
  // This flag lives across the token boundary, and will
  // be reset after forIn or forInit head is printed
  forInOrInitHeadAccumulate = 1 << 7,
  forInOrInitHeadAccumulatePassThroughMask = 0b10000000,
  // Set while printing the binding of a `using` declaration in a for-of head
  // (see VariableDeclaration); cleared by the next printed token.
  usingForOfBinding = 1 << 8,
  // Set while printing a class heritage and the leading `new`s of its
  // expression; cleared by the next printed token.
  classHeritage = 1 << 9,
}

export type NodeHandler<R> = (
  node: t.Node,
  // todo:
  // node: K extends keyof typeof t
  //   ? Extract<typeof t[K], { type: "string" }>
  //   : t.Node,
  parent: t.Node,
  parentId: number,
  tokenContext?: number,
  getRawIdentifier?: (node: t.Identifier) => string,
) => R | undefined;

for (const type of Object.keys(parens) as (keyof typeof parens)[]) {
  const func = parens[type];
  const info = generatorInfos[type];
  if (info !== undefined) {
    info.needsParens = func as NodeHandler<boolean>;
  }
}

// Whether the parent prints something right after the node, such as `()` in
// `node()`, `.x` in `node.x` or `!` in `node!`.
export function hasPostfixPart(node: t.Node, parent: t.Node | null): boolean {
  return (
    parent != null &&
    parens.hasPostfixPart(node, parent, generatorInfos[parent.type]!.id)
  );
}

export { decoratorNeedsParens, newCalleeNeedsParens } from "./parentheses.ts";

// Whether wrapping `node` in parentheses keeps the code valid, which is not
// the case for nodes that are neither expressions nor types, such as a class
// body or a Flow predicate
export function canBeParenthesized(node: t.Node): boolean {
  return isExpression(node) || isTSType(node) || isFlowType(node);
}

export function isLastChild(parent: t.Node, child: t.Node) {
  const visitorKeys = VISITOR_KEYS[parent.type];
  for (let i = visitorKeys.length - 1; i >= 0; i--) {
    const val = (parent as any)[visitorKeys[i]] as t.Node | t.Node[] | null;
    if (val === child) {
      return true;
    } else if (Array.isArray(val)) {
      let j = val.length - 1;
      while (j >= 0 && val[j] === null) j--;
      return j >= 0 && val[j] === child;
    } else if (val) {
      return false;
    }
  }
  return false;
}
