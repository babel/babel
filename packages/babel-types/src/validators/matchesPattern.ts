import {
  isIdentifier,
  isMetaProperty,
  isMemberExpression,
  isPrivateName,
  isStringLiteral,
  isSuper,
  isThisExpression,
} from "./generated/index.ts";
import type * as t from "../index.ts";

function isMemberExpressionLike(
  node: t.Node | undefined | null,
): node is t.MemberExpression | t.MetaProperty {
  return isMemberExpression(node) || isMetaProperty(node);
}

/**
 * Determines whether or not the input node `member` matches the
 * input `match`.
 *
 * For example, given the match `React.createClass` it would match the
 * parsed nodes of `React.createClass` and `React["createClass"]`.
 */
export default function matchesPattern(
  member: t.Node | null | undefined,
  match: string | string[],
  allowPartial?: boolean,
): boolean {
  // not a member expression
  if (!isMemberExpressionLike(member)) return false;

  const parts = Array.isArray(match) ? match : match.split(".");
  const nodes: t.Node[] = [member];
  do {
    member = isMetaProperty(member) ? member.meta : member.object;
    nodes.push(member);
  } while (isMemberExpressionLike(member));

  if (nodes.length < parts.length) return false;
  if (!allowPartial && nodes.length > parts.length) return false;

  for (let i = 0, j = nodes.length - 1; i < parts.length; i++, j--) {
    const node = nodes[j];
    let value;
    if (isMemberExpression(node)) {
      const { computed, property } = node;
      if (computed) {
        if (!isStringLiteral(property)) return false;
        value = property.value;
      } else if (isPrivateName(property)) {
        value = "#" + property.id.name;
      } else {
        value = property.name;
      }
    } else if (isMetaProperty(node)) {
      value = node.property.name;
    } else if (isIdentifier(node)) {
      value = node.name;
    } else if (isThisExpression(node)) {
      value = "this";
    } else if (isSuper(node)) {
      value = "super";
    } else {
      return false;
    }

    if (parts[i] !== value) return false;
  }

  return true;
}
