import type Printer from "../printer.ts";
import { isLiteral, isPattern } from "@babel/types";
import * as charCodes from "charcodes";
import type * as t from "@babel/types";
import { TokenContext, hasPostfixPart } from "../node/index.ts";

export function UnaryExpression(this: Printer, node: t.UnaryExpression) {
  const { operator } = node;
  const firstChar = operator.charCodeAt(0);
  if (firstChar >= charCodes.lowercaseA && firstChar <= charCodes.lowercaseZ) {
    this.word(operator);
    this.space();
  } else {
    this.tokenChar(firstChar);
  }

  this.print(node.argument);
}

export function DoExpression(this: Printer, node: t.DoExpression) {
  if (node.async) {
    this.word("async", true);
    this.space();
  }
  this.word("do");
  this.space();
  this.print(node.body);
}

export function ParenthesizedExpression(
  this: Printer,
  node: t.ParenthesizedExpression,
) {
  this.token("(");
  const oldNoLineTerminatorAfterNode = this.enterDelimited();
  this.print(node.expression, undefined, true);
  this._noLineTerminatorAfterNode = oldNoLineTerminatorAfterNode;
  this.rightParens(node);
}

export function UpdateExpression(this: Printer, node: t.UpdateExpression) {
  if (node.prefix) {
    this.token(node.operator, false, 0, true);
    this.print(node.argument);
  } else {
    this.print(node.argument, true);
    this.token(node.operator, false, 0, true);
  }
}

export function ConditionalExpression(
  this: Printer,
  node: t.ConditionalExpression,
) {
  this.print(node.test);
  this.space();
  this.token("?");
  this.space();
  this.print(node.consequent);
  this.space();
  this.token(":");
  this.space();
  this.print(node.alternate);
}

function _printExpressionArguments(
  this: Printer,
  node:
    | t.CallExpression
    | t.NewExpression
    | t.OptionalCallExpression
    | t.OptionalPartialCallExpression
    | t.PartialCallExpression
    | t.PartialNewExpression,
) {
  this.token("(");
  const oldNoLineTerminatorAfterNode = this.enterDelimited();
  this.printList(
    node.arguments,
    this.shouldPrintTrailingComma(")"),
    undefined,
    undefined,
    undefined,
    true,
  );
  this._noLineTerminatorAfterNode = oldNoLineTerminatorAfterNode;
  this.rightParens(node);
}

export function NewExpression(
  this: Printer,
  node: t.NewExpression,
  parent: t.Node,
) {
  const omitArguments =
    this.format.minified &&
    node.arguments.length === 0 &&
    !node.typeArguments &&
    // `new f<T>` would end with type arguments, which are ambiguous before
    // some operators: `new f<T>-x` is `(new f < T) > -x`
    node.callee.type !== "TSInstantiationExpression";
  const wrapInParens = omitArguments && hasPostfixPart(node, parent);
  if (wrapInParens) this.token("(");
  const { tokenContext } = this;
  this.word("new");
  this.space();
  this.tokenContext |= tokenContext & TokenContext.classHeritage;
  this.print(node.callee);
  if (omitArguments) {
    if (wrapInParens) this.token(")");
    return;
  }

  this.print(node.typeArguments);

  if (
    node.arguments.length === 0 &&
    this.tokenMap &&
    !this.tokenMap.endMatches(node, ")") &&
    (!hasPostfixPart(node, parent) || node.extra?.parenthesized)
  ) {
    return;
  }

  _printExpressionArguments.call(this, node);
}

// Prevent the inner comments of `f~()`, `a?.~()` and `new F~()` from being
// printed after `?.` or `~`: they are printed inside the parentheses, like
// the ones of `f()`. When the original tokens of the node are known, they
// are printed at their original position instead.
function _resetInnerComments(this: Printer, node: t.Node) {
  if (!this.tokenMap?.has(node)) {
    this._innerCommentsState = 0; /* INNER_COMMENT_STATE.DISALLOWED */
  }
}

function _printPartialArguments(
  this: Printer,
  node:
    | t.OptionalPartialCallExpression
    | t.PartialCallExpression
    | t.PartialNewExpression,
) {
  this.token("~");
  _resetInnerComments.call(this, node);
  _printExpressionArguments.call(this, node);
}

export function PartialNewExpression(
  this: Printer,
  node: t.PartialNewExpression,
) {
  this.word("new");
  this.space();
  this.print(node.callee, true);

  _printPartialArguments.call(this, node);
}

export function SequenceExpression(this: Printer, node: t.SequenceExpression) {
  this.printList(node.expressions);
}

export function ThisExpression(this: Printer) {
  this.word("this");
}

export function Super(this: Printer) {
  this.word("super");
}

export function _shouldPrintDecoratorsBeforeExport(
  this: Printer,
  node: t.ExportDeclaration & { declaration: t.ClassDeclaration },
) {
  return (
    typeof node.start === "number" && node.start === node.declaration.start
  );
}

export function Decorator(this: Printer, node: t.Decorator) {
  this.token("@");
  const { expression } = node;
  this.print(expression);
  this.newline();
}

export function OptionalMemberExpression(
  this: Printer,
  node: t.OptionalMemberExpression,
) {
  let { computed } = node;
  const { optional, property } = node;

  this.print(node.object);

  const propertyType = property.type;
  if (propertyType === "MemberExpression") {
    if (!computed) {
      throw new TypeError(
        "Got a MemberExpression for MemberExpression property",
      );
    }
  } else if (
    propertyType !== "Identifier" &&
    isLiteral(property) &&
    // @ts-expect-error todo(flow->ts) maybe instead of typeof check specific literal types?
    typeof property.value === "number"
  ) {
    computed = true;
  }
  if (optional) {
    this.token("?.");
  }

  if (computed) {
    this.token("[");
    this.print(property);
    this.token("]");
  } else {
    if (!optional) {
      this.token(".");
    }
    this.print(property);
  }
}

export function OptionalCallExpression(
  this: Printer,
  node: t.OptionalCallExpression,
) {
  this.print(node.callee);

  if (node.optional) {
    this.token("?.");
  }

  this.print(node.typeArguments);

  _printExpressionArguments.call(this, node);
}

export function CallExpression(this: Printer, node: t.CallExpression) {
  this.print(node.callee);

  this.print(node.typeArguments);

  _printExpressionArguments.call(this, node);
}

export function OptionalPartialCallExpression(
  this: Printer,
  node: t.OptionalPartialCallExpression,
) {
  this.print(node.callee, !node.optional);

  if (node.optional) {
    this.token("?.", true);
    _resetInnerComments.call(this, node);
  }

  _printPartialArguments.call(this, node);
}

export function PartialCallExpression(
  this: Printer,
  node: t.PartialCallExpression,
) {
  this.print(node.callee, true);

  _printPartialArguments.call(this, node);
}

export function Import(this: Printer) {
  this.word("import");
}

export function AwaitExpression(this: Printer, node: t.AwaitExpression) {
  this.word("await");
  // The argument is missing in F# pipelines: `x |> await`
  if (node.argument) {
    this.space();
    this.print(node.argument);
  }
}

export function YieldExpression(this: Printer, node: t.YieldExpression) {
  if (node.delegate) {
    this.word("yield", true);
    this.token("*");
    if (node.argument) {
      this.space();
      // line terminators are allowed after yield*
      this.print(node.argument);
    }
  } else if (node.argument) {
    this.word("yield", true);
    this.space();
    this.print(node.argument);
  } else {
    this.word("yield");
  }
}

export function EmptyStatement(this: Printer) {
  this.semicolon(true /* force */);
}

export function ExpressionStatement(
  this: Printer,
  node: t.ExpressionStatement,
) {
  this.tokenContext |= TokenContext.expressionStatement;
  this.print(node.expression);
  this.semicolon();
}

export function AssignmentPattern(this: Printer, node: t.AssignmentPattern) {
  this.print(node.left);
  if (node.left.type === "Identifier" || isPattern(node.left)) {
    if (node.left.optional) this.token("?");
    this.print(node.left.typeAnnotation);
  }
  this.space();
  this.token("=");
  this.space();
  this.print(node.right);
}

export function AssignmentExpression(
  this: Printer,
  node: t.AssignmentExpression | t.LogicalExpression,
) {
  this.print(node.left);

  this.space();
  this.token(node.operator, false, 0, true);
  this.space();

  this.print(node.right);
}

export { AssignmentExpression as LogicalExpression };

export function BinaryExpression(this: Printer, node: t.BinaryExpression) {
  this.print(node.left);

  this.space();
  const { operator } = node;
  if (operator.charCodeAt(0) === charCodes.lowercaseI) {
    this.word(operator);
  } else {
    this.token(operator, false, 0, true);
    this.setLastChar(operator.charCodeAt(operator.length - 1));
  }
  this.space();

  this.print(node.right);
}

export function BindExpression(this: Printer, node: t.BindExpression) {
  this.print(node.object);
  this.token("::");
  this.print(node.callee);
}

export function MemberExpression(this: Printer, node: t.MemberExpression) {
  this.print(node.object);

  const property = node.property;
  const propertyType = property.type;
  let computed = node.computed;

  if (propertyType === "MemberExpression") {
    if (!computed) {
      throw new TypeError(
        "Got a MemberExpression for MemberExpression property",
      );
    }
  } else if (
    propertyType !== "Identifier" &&
    isLiteral(property) &&
    // @ts-expect-error todo(flow->ts) maybe use specific literal types
    typeof property.value === "number"
  ) {
    computed = true;
  }

  if (computed) {
    const oldNoLineTerminatorAfterNode = this.enterDelimited();
    this.token("[");
    this.print(property, undefined, true);
    this.token("]");
    this._noLineTerminatorAfterNode = oldNoLineTerminatorAfterNode;
  } else {
    this.token(".");
    this.print(property);
  }
}

export function MetaProperty(this: Printer, node: t.MetaProperty) {
  this.print(node.meta);
  this.token(".");
  this.print(node.property);
}

export function PrivateName(this: Printer, node: t.PrivateName) {
  this.token("#");
  this.print(node.id);
}

export function V8IntrinsicIdentifier(
  this: Printer,
  node: t.V8IntrinsicIdentifier,
) {
  this.token("%");
  this.word(node.name);
}

export function ModuleExpression(this: Printer, node: t.ModuleExpression) {
  this.word("module", true);
  this.space();
  this.token("{");
  this.indent();
  const { body } = node;
  if (body.body.length || body.directives.length) {
    this.newline();
  }
  this.print(body);
  this.dedent();
  this.rightBrace(node);
}
