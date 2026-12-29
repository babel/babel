import type Printer from "../printer.ts";
import type * as t from "@babel/types";

import * as charCodes from "charcodes";
import { _shouldPrintDecoratorsBeforeExport } from "./expressions.ts";
import { _tsPrintClassMemberModifiers } from "./typescript.ts";
import { _variance } from "./flow.ts";
import { _methodHead } from "./methods.ts";
import { TokenContext } from "../node/index.ts";

export function ClassDeclaration(
  this: Printer,
  node: t.ClassDeclaration,
  parent: t.Node,
) {
  if (node.decorators?.length) {
    const parentType = parent?.type;
    const inExport =
      parentType === "ExportDefaultDeclaration" ||
      parentType === "ExportNamedDeclaration";

    if (
      !inExport ||
      !_shouldPrintDecoratorsBeforeExport.call(
        this,
        parent as t.ExportDeclaration & { declaration: t.ClassDeclaration },
      )
    ) {
      this.printJoin(node.decorators);
    }
  }

  if (node.declare) {
    // TS
    this.word("declare");
    this.space();
  }

  if (node.abstract) {
    // TS
    this.word("abstract");
    this.space();
  }

  this.word("class");

  if (node.id) {
    this.space();
    this.print(node.id);
  }

  this.print(node.typeParameters);

  if (node.superClass) {
    this.space();
    this.word("extends");
    this.space();
    this.tokenContext |= TokenContext.classHeritage;
    this.print(node.superClass);
    this.print(node.superTypeArguments);
  }

  if (node.implements) {
    this.space();
    this.word("implements");
    this.space();
    this.printList(node.implements);
  }

  this.space();
  this.print(node.body);
}

export { ClassDeclaration as ClassExpression };

export function ClassBody(this: Printer, node: t.ClassBody) {
  this.token("{");
  if (node.body.length === 0) {
    this.token("}");
  } else {
    const separator = classBodyEmptySemicolonsPrinter(this, node);
    separator?.(-1); // print leading semicolons in preserveFormat mode

    const oldNoLineTerminatorAfterNode = this.enterDelimited();
    this.printJoin(node.body, true, true, separator, true, true);
    this._noLineTerminatorAfterNode = oldNoLineTerminatorAfterNode;

    if (!this.endsWith(charCodes.lineFeed)) this.newline();

    this.rightBrace(node);
  }
}

function classBodyEmptySemicolonsPrinter(printer: Printer, node: t.ClassBody) {
  if (!printer.tokenMap || node.start == null || node.end == null) {
    return null;
  }

  // "empty statements" in class bodies are not represented in the AST.
  // Print them by checking if there are any ; tokens between the current AST
  // member and the next one.

  const indexes = printer.tokenMap.getIndexes(node);
  if (!indexes) return null;

  let k = 1; // start from 1 to skip '{'

  let occurrenceCount = 0;

  let nextLocIndex = 0;
  const advanceNextLocIndex = () => {
    while (
      nextLocIndex < node.body.length &&
      node.body[nextLocIndex].start == null
    ) {
      nextLocIndex++;
    }
  };
  advanceNextLocIndex();

  return (i: number) => {
    if (nextLocIndex <= i) {
      nextLocIndex = i + 1;
      advanceNextLocIndex();
    }

    const end =
      nextLocIndex === node.body.length
        ? node.end
        : node.body[nextLocIndex].start;

    let tok;
    while (
      k < indexes.length &&
      printer.tokenMap!.matchesOriginal(
        (tok = printer._tokens![indexes[k]]),
        ";",
      ) &&
      tok.start < end!
    ) {
      printer.tokenChar(charCodes.semicolon, occurrenceCount++);
      k++;
    }
  };
}

function printClassProperty(
  this: Printer,
  node: t.ClassProperty | t.ClassAccessorProperty | t.ClassPrivateProperty,
  isAccessor: boolean,
  isPrivate: boolean,
) {
  this.printJoin(node.decorators);

  if (
    !isPrivate &&
    (isAccessor || !node.static) &&
    !this.format.preserveFormat
  ) {
    // catch up to property key, avoid line break
    // between member modifiers and the property key.
    const endLine = node.key.loc?.end?.line;
    if (endLine) this.catchUp(endLine);
  }

  _tsPrintClassMemberModifiers.call(this, node);

  if (isAccessor) {
    this.word("accessor", true);
    this.space();
  }

  _variance.call(this, node);
  if (!isPrivate && (node as t.ClassProperty).computed) {
    this.token("[");
    this.print(node.key);
    this.token("]");
  } else {
    this.print(node.key);
  }

  // TS
  if (node.optional) this.token("?");
  if (node.definite) this.token("!");

  this.print(node.typeAnnotation);
  if (node.value) {
    this.space();
    this.token("=");
    this.space();
    this.print(node.value);
  }
  this.semicolon();
}

export function ClassProperty(this: Printer, node: t.ClassProperty) {
  printClassProperty.call(this, node, false, false);
}

export function ClassAccessorProperty(
  this: Printer,
  node: t.ClassAccessorProperty,
) {
  printClassProperty.call(this, node, true, false);
}

export function ClassPrivateProperty(
  this: Printer,
  node: t.ClassPrivateProperty,
) {
  printClassProperty.call(this, node, false, true);
}

export function ClassMethod(
  this: Printer,
  node: t.ClassMethod | t.ClassPrivateMethod,
) {
  _classMethodHead.call(this, node);
  this.space();
  this.print(node.body);
}

export { ClassMethod as ClassPrivateMethod };

export function _classMethodHead(
  this: Printer,
  node: t.ClassMethod | t.ClassPrivateMethod | t.TSDeclareMethod,
  allowDecorators = true,
) {
  if (allowDecorators) {
    this.printJoin((node as t.ClassMethod | t.ClassPrivateMethod).decorators);
  }

  if (!this.format.preserveFormat) {
    // catch up to method key, avoid line break
    // between member modifiers/method heads and the method key.
    const endLine = node.key.loc?.end?.line;
    if (endLine) this.catchUp(endLine);
  }

  _tsPrintClassMemberModifiers.call(this, node);
  _methodHead.call(this, node);
}

export function StaticBlock(this: Printer, node: t.StaticBlock) {
  this.word("static");
  this.space();
  this.token("{");
  if (node.body.length === 0) {
    this.token("}");
  } else {
    this.newline();
    this.printSequence(node.body, true);
    this.rightBrace(node);
  }
}

export function StructDeclaration(this: Printer, node: t.StructDeclaration) {
  this.word("struct", true);

  if (node.id) {
    this.space();
    this.print(node.id);
  }

  if (node.superClass) {
    this.space();
    this.word("extends");
    this.space();
    this.tokenContext |= TokenContext.classHeritage;
    this.print(node.superClass);
  }

  this.space();
  this.print(node.body);
}

export { ClassBody as StructBody };
