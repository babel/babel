import {
  isFunction,
  isCatchClause,
  isBlockStatement,
  isScopable,
  isPattern,
} from "./generated/index.ts";
import { FLIPPED_ALIAS_KEYS } from "../definitions/index.ts";
import type * as t from "../index.ts";

// Whether nodes of a type are scopes. `@babel/traverse` calls `isScope` for
// every visited path, so the common cases take a single lookup.
const SCOPE = 1;
// a block, except as the body of a function or a catch clause
const BLOCK = 2;
// a pattern, only as a parameter of a function or a catch clause
const PATTERN = 3;
// Placeholders match some aliases depending on their `expectedNode`
const PLACEHOLDER = 4;
const scopeKinds = new Map<string, number>();
for (const type of FLIPPED_ALIAS_KEYS.Scopable) scopeKinds.set(type, SCOPE);
scopeKinds.set("BlockStatement", BLOCK);
for (const type of FLIPPED_ALIAS_KEYS.Pattern) scopeKinds.set(type, PATTERN);
scopeKinds.set("Placeholder", PLACEHOLDER);
const functionTypes = new Set<string>(FLIPPED_ALIAS_KEYS.Function);

/**
 * Check if the input `node` is a scope.
 */
export default function isScope(
  node: t.Node | null | undefined,
  parent: t.Node,
): boolean {
  if (node == null) return false;
  const kind = scopeKinds.get(node.type);
  if (kind === undefined) return false;
  if (kind === SCOPE) return true;
  if (kind === PLACEHOLDER) return isScopeWithPlaceholder(node, parent);
  if (parent == null) return kind === BLOCK;
  const parentType = parent.type;
  if (parentType === "Placeholder") {
    return isScopeWithPlaceholder(node, parent);
  }
  // The body or the parameters of a function or a catch clause
  const inFunction =
    functionTypes.has(parentType) || parentType === "CatchClause";
  return kind === BLOCK ? !inFunction : inFunction;
}

function isScopeWithPlaceholder(node: t.Node, parent: t.Node): boolean {
  // If a BlockStatement is an immediate descendent of a Function/CatchClause, it must be in the body.
  // Hence we skipped the parentKey === "params" check
  if (isBlockStatement(node) && (isFunction(parent) || isCatchClause(parent))) {
    return false;
  }

  // If a Pattern is an immediate descendent of a Function/CatchClause, it must be in the params.
  // Hence we skipped the parentKey === "params" check
  if (isPattern(node) && (isFunction(parent) || isCatchClause(parent))) {
    return true;
  }

  return isScopable(node);
}
