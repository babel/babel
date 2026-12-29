/* eslint-disable @typescript-eslint/no-unsafe-enum-comparison */

import Buffer, { getSpaces, LAST_CHAR_KINDS } from "./buffer.ts";
import type { Loc, Pos } from "./buffer.ts";
import {
  canBeParenthesized,
  decoratorNeedsParens,
  isLastChild,
  newCalleeNeedsParens,
} from "./node/index.ts";
import { generatorInfos } from "./nodes.ts";
import type * as t from "@babel/types";
import { isExpression, isFunction, isStatement } from "@babel/types";
import type { Opts as jsescOptions } from "jsesc";

import { TokenMap } from "./token-map.ts";

import type { GeneratorOptions } from "./index.ts";
import type SourceMap from "./source-map.ts";
import type { Token } from "@babel/parser";

import * as charCodes from "charcodes";

// Whether `str` is a plain decimal integer literal (allowing numeric
// separators `_` and leading `-`) that needs a space before a following `.`.
function isPlainDecimalInteger(str: string): boolean {
  const len = str.length;
  if (len === 1) return true;
  for (let i = 0; i < len; i++) {
    const c = str.charCodeAt(i);
    if (
      (c < charCodes.digit0 || c > charCodes.digit9) &&
      c !== charCodes.underscore &&
      c !== charCodes.dash
    ) {
      return false;
    }
  }
  return true;
}

// Cache of the regexes used to strip the original indentation of
// multi-line block comments, indexed by the indentation width.
const commentIndentRegexes: RegExp[] = [];
const HAS_NEWLINE = /[\n\r\u2028\u2029]/;
const HAS_NEWLINE_OR_BLOCK_COMMENT_END = /[\n\r\u2028\u2029]|\*\//;
// https://tc39.es/ecma262/#sec-white-space
const NON_WHITESPACE_RE = /[\S\n\r\u2028\u2029]/g;

function commentIsNewline(c: t.Comment) {
  return c.type === "CommentLine" || HAS_NEWLINE.test(c.value);
}

import { TokenContext } from "./node/index.ts";
import { _getRawIdentifier } from "./generators/types.ts";

const enum COMMENT_TYPE {
  LEADING,
  INNER,
  TRAILING,
}

const enum COMMENT_SKIP_NEWLINE {
  DEFAULT,
  ALL,
  LEADING,
  TRAILING,
}

const enum PRINT_COMMENT_HINT {
  SKIP,
  ALLOW,
  DEFER,
}

const enum PRINTER_FLAGS {
  EMPTY = 0,
  PRESERVE_FORMAT = 1 << 0,
  COMPACT = 1 << 1,
  CONCISE = 1 << 2,
  RETAIN_LINES = 1 << 3,
  RETAIN_FUNCTION_PARENS = 1 << 4,
  AUX_COMMENTS = 1 << 5,
  MINIFIED = 1 << 6,
  SOURCE_MAPS = 1 << 7,
}

const enum INNER_COMMENTS_STATE {
  DISALLOWED = 0,
  ALLOWED = 1,
  PRINTED = 2,

  WITH_INDENT = 4,
  MASK = 3,
}

const enum PRINT_COMMENTS_RESULT {
  PRINTED_NONE = 0,
  PRINTED_SOME = 1,
  PRINTED_ALL = 2,
}

export type Format = {
  shouldPrintComment: (comment: string) => boolean;
  preserveFormat: boolean | undefined;
  retainLines: boolean | undefined;
  retainFunctionParens: boolean | undefined;
  comments: boolean | undefined;
  auxiliaryCommentBefore: string | undefined;
  auxiliaryCommentAfter: string | undefined;
  compact: boolean | "auto" | undefined;
  minified: boolean | undefined;
  concise: boolean | undefined;
  jsescOption: jsescOptions;
  /**
   * For use with the Hack-style pipe operator.
   * Changes what token is used for pipe bodies’ topic references.
   */
  topicToken?: GeneratorOptions["topicToken"];
};

interface PrintListOptions {
  separator?: (this: Printer, occurrenceCount: number, last: boolean) => void;
  statement?: boolean;
  indent?: boolean;
  printTrailingSeparator?: boolean;
}

class Printer {
  constructor(
    format: Format,
    map: SourceMap | null,
    tokens: Token[] | null = null,
    originalCode: string | null = null,
  ) {
    this.format = format;

    this._tokens = tokens;
    this._originalCode = originalCode;

    this._buf = new Buffer(map);

    const {
      preserveFormat,
      compact,
      concise,
      retainLines,
      retainFunctionParens,
      minified,
    } = format;
    if (preserveFormat) {
      this._flags |= PRINTER_FLAGS.PRESERVE_FORMAT;
    }
    if (compact) {
      this._flags |= PRINTER_FLAGS.COMPACT;
    }
    if (concise) {
      this._flags |= PRINTER_FLAGS.CONCISE;
    }
    if (retainLines) {
      this._flags |= PRINTER_FLAGS.RETAIN_LINES;
    }
    if (retainFunctionParens) {
      this._flags |= PRINTER_FLAGS.RETAIN_FUNCTION_PARENS;
    }
    if (format.auxiliaryCommentBefore || format.auxiliaryCommentAfter) {
      this._flags |= PRINTER_FLAGS.AUX_COMMENTS;
    }
    if (minified) {
      this._flags |= PRINTER_FLAGS.MINIFIED;
    }
    if (map !== null) {
      this._flags |= PRINTER_FLAGS.SOURCE_MAPS;
    }
  }

  declare format: Format;

  enterDelimited() {
    const oldNoLineTerminatorAfterNode = this._noLineTerminatorAfterNode;
    if (oldNoLineTerminatorAfterNode !== null) {
      this._noLineTerminatorAfterNode = null;
    }
    return oldNoLineTerminatorAfterNode;
  }

  tokenContext: number = TokenContext.normal;

  _tokens: Token[] | null = null;
  _originalCode: string | null = null;

  declare _buf: Buffer;
  _currentNode: t.Node | null = null;
  _currentTypeId: number | null = null;
  _indent: number = 0;
  _insideAux: boolean = false;
  _noLineTerminator: boolean = false;
  _noLineTerminatorAfterNode: t.Node | null = null;
  _printAuxAfterOnNextUserNode: boolean = false;
  _printedComments = new Set<t.Comment>();
  _lastCommentLine = 0;
  _innerCommentsState = INNER_COMMENTS_STATE.PRINTED;
  _flags = PRINTER_FLAGS.EMPTY;

  tokenMap: TokenMap | null = null;

  _boundGetRawIdentifier: ((node: t.Identifier) => string) | null = null;

  generate(ast: t.Node) {
    if (this.format.preserveFormat) {
      this.tokenMap = new TokenMap(ast, this._tokens!, this._originalCode!);
      this._boundGetRawIdentifier = _getRawIdentifier.bind(this);
    }
    this.print(ast);
    this._maybeAddAuxComment();

    return this._buf.get();
  }

  /**
   * Increment indent size.
   */

  indent(flags = this._flags): void {
    if (
      flags &
      (PRINTER_FLAGS.PRESERVE_FORMAT |
        PRINTER_FLAGS.COMPACT |
        PRINTER_FLAGS.CONCISE)
    ) {
      return;
    }

    this._indent += 2;
  }

  /**
   * Decrement indent size.
   */

  dedent(flags = this._flags): void {
    if (
      flags &
      (PRINTER_FLAGS.PRESERVE_FORMAT |
        PRINTER_FLAGS.COMPACT |
        PRINTER_FLAGS.CONCISE)
    ) {
      return;
    }

    this._indent -= 2;
  }

  /**
   * If the next token is on the same line, we must first print a semicolon.
   * This option is only used in `preserveFormat` node, for semicolons that
   * might have omitted due to them being absent in the original code (thanks
   * to ASI).
   *
   * We need both *NextToken and *NextNode because we only want to insert the
   * semicolon when the next token starts a new node, and not in cases like
   * foo} (where } is not starting a new node). So we first set *NextNode, and
   * then the print() method will move it to *NextToken.
   */
  _printSemicolonBeforeNextNode: number = -1;
  _printSemicolonBeforeNextToken: number = -1;

  /**
   * Add a semicolon to the buffer.
   */
  semicolon(force: boolean = false): void {
    const flags = this._flags;
    if (flags & PRINTER_FLAGS.AUX_COMMENTS) {
      this._maybeAddAuxComment();
    }
    if (flags & PRINTER_FLAGS.PRESERVE_FORMAT) {
      const node = this._currentNode!;
      if (node.start != null && node.end != null) {
        const tokenMap = this.tokenMap!;
        const lastTok = tokenMap.getLastToken(node);
        if (
          !lastTok ||
          lastTok.end !== node.end ||
          !tokenMap.matchesOriginal(lastTok, ";")
        ) {
          // no semicolon
          this._printSemicolonBeforeNextNode = this._buf.getCurrentLine();
          return;
        }
        this._catchUpTo(lastTok.loc.start);
      }
    }
    if (force) {
      this._maybeIndent();
      this._buf.appendChar(charCodes.semicolon);
    } else {
      this._buf.queue(charCodes.semicolon);
    }
    this._noLineTerminator = false;
  }

  /**
   * Add a right brace to the buffer.
   */

  rightBrace(node: t.Node): void {
    if (this._flags & PRINTER_FLAGS.MINIFIED) {
      this._buf.removeLastSemicolon();
    }
    this.sourceEnd(node, -1);
    this.token("}");
  }

  rightParens(node: t.Node): void {
    this.sourceEnd(node, -1);
    this.token(")");
  }

  /**
   * Add a space to the buffer unless it is compact.
   */

  space(): void {
    if (this._flags & (PRINTER_FLAGS.PRESERVE_FORMAT | PRINTER_FLAGS.COMPACT)) {
      return;
    }

    const buf = this._buf;
    const queued = buf._queuedChar;
    if (queued !== 0) {
      if (queued === charCodes.space) return;
      buf._appendChar(queued);
    } else {
      const last = buf._last;
      if (
        last === 0 ||
        last === charCodes.space ||
        last === charCodes.lineFeed
      ) {
        return;
      }
    }
    buf._queuedChar = charCodes.space;
    buf._last = LAST_CHAR_KINDS.NORMAL;
  }

  /**
   * Writes a token that can't be safely parsed without taking whitespace into account.
   */

  word(str: string, noLineTerminatorAfter: boolean = false): void {
    this.tokenContext &= TokenContext.forInOrInitHeadAccumulatePassThroughMask;

    if (this._innerCommentsState !== INNER_COMMENTS_STATE.PRINTED) {
      this._maybePrintInnerComments(str);
    }

    const flags = this._flags;
    if (flags & PRINTER_FLAGS.AUX_COMMENTS) {
      this._maybeAddAuxComment();
    }

    if (flags & PRINTER_FLAGS.PRESERVE_FORMAT) this._catchUpToCurrentToken(str);

    const buf = this._buf;
    const lastChar = buf._last;

    if (
      lastChar === LAST_CHAR_KINDS.INTEGER ||
      lastChar === LAST_CHAR_KINDS.WORD ||
      // prevent concatenating words and creating // comment out of division and regex
      (lastChar === charCodes.slash && str.charCodeAt(0) === charCodes.slash)
    ) {
      buf.queue(charCodes.space);
    }
    this._maybeIndent();
    buf.append(str, false);

    buf._last = LAST_CHAR_KINDS.WORD;
    this._noLineTerminator = noLineTerminatorAfter;
  }

  /**
   * Writes a number token so that we can validate if it is an integer.
   */

  number(str: string, number?: number): void {
    this.word(str);

    // Integer tokens need special handling because they cannot have '.'s inserted immediately after them.
    if (Number.isInteger(number) && isPlainDecimalInteger(str)) {
      this._buf._last = LAST_CHAR_KINDS.INTEGER;
    }
  }

  /**
   * Writes a simple token.
   *
   * @param str The string to append.
   * @param [maybeNewline=false] Whether `str` might potentially
   *    contain a line terminator or not.
   * @param [occurrenceCount=0] The occurrence count of this token in
   *    the current node. This is used when printing in `preserveFormat` mode,
   *    to know which token we should map to (for example, to disambiguate the
   *    commas in an array literal).
   * @param [mayNeedSpace=false] Check whether a whitespace might be
   *    needed after this token, and if so, add a whitespace after it.
   */
  token(
    str: string,
    maybeNewline = false,
    occurrenceCount = 0,
    mayNeedSpace: boolean = false,
  ): void {
    this.tokenContext &= TokenContext.forInOrInitHeadAccumulatePassThroughMask;

    if (this._innerCommentsState !== INNER_COMMENTS_STATE.PRINTED) {
      this._maybePrintInnerComments(str, occurrenceCount);
    }

    const flags = this._flags;
    if (flags & PRINTER_FLAGS.AUX_COMMENTS) {
      this._maybeAddAuxComment();
    }

    if (flags & PRINTER_FLAGS.PRESERVE_FORMAT) {
      this._catchUpToCurrentToken(str, occurrenceCount);
    }

    if (mayNeedSpace) {
      const strFirst = str.charCodeAt(0);
      const lastChar = this._buf._last;
      if (
        // space is mandatory to avoid outputting <!--
        // http://javascript.spec.whatwg.org/#comment-syntax
        (((strFirst === charCodes.dash && str === "--") ||
          // Needs spaces to avoid changing a! == 0 to a!== 0
          strFirst === charCodes.equalsTo) &&
          lastChar === charCodes.exclamationMark) ||
        // Need spaces for operators of the same kind to avoid: `a+++b`
        (strFirst === charCodes.plusSign && lastChar === charCodes.plusSign) ||
        (strFirst === charCodes.dash && lastChar === charCodes.dash) ||
        // Hack pipe topic tokens next to operators: `^^ ^ 2` must not become
        // `^^^2`, and `% % 2` must not become `%%2`
        (strFirst === charCodes.caret && lastChar === charCodes.caret) ||
        (strFirst === charCodes.percentSign &&
          lastChar === charCodes.percentSign) ||
        // Needs spaces to avoid changing `a < <div />` to `a<<div />`, which
        // would be tokenized as `a << div />`.
        (strFirst === charCodes.lessThan && lastChar === charCodes.lessThan) ||
        // Needs spaces to avoid changing `f<T> == x` to `f<T>==x`, which would
        // be tokenized as `f < T >= =x`. Any other `>` is a token on its own:
        // `x as A<B>==c` and `<a />==c` are tokenized as written.
        ((strFirst === charCodes.equalsTo ||
          strFirst === charCodes.greaterThan) &&
          lastChar === LAST_CHAR_KINDS.TS_INSTANTIATION_TYPE_ARGUMENTS) ||
        // Needs spaces to avoid changing '34' to '34.', which would still be a valid number.
        (strFirst === charCodes.dot && lastChar === LAST_CHAR_KINDS.INTEGER)
      ) {
        this._buf.queue(charCodes.space);
      }
    }
    this._maybeIndent();
    this._buf.append(str, maybeNewline);
    this._noLineTerminator = false;
  }

  tokenChar(char: number, occurrenceCount = 0): void {
    this.tokenContext &= TokenContext.forInOrInitHeadAccumulatePassThroughMask;

    if (this._innerCommentsState !== INNER_COMMENTS_STATE.PRINTED) {
      this._maybePrintInnerComments(char, occurrenceCount);
    }

    const flags = this._flags;
    if (flags & PRINTER_FLAGS.AUX_COMMENTS) {
      this._maybeAddAuxComment();
    }

    if (flags & PRINTER_FLAGS.PRESERVE_FORMAT) {
      this._catchUpToCurrentToken(char, occurrenceCount);
    }

    const buf = this._buf;
    const lastChar = buf._last;
    if (
      // Need spaces for operators of the same kind to avoid: `a+++b`
      (lastChar === char &&
        (char === charCodes.plusSign || char === charCodes.dash)) ||
      // Needs spaces to avoid changing '34' to '34.', which would still be a valid number.
      (lastChar === LAST_CHAR_KINDS.INTEGER && char === charCodes.dot)
    ) {
      buf.queue(charCodes.space);
    }
    this._maybeIndent();
    buf.appendChar(char);
    this._noLineTerminator = false;
  }

  /**
   * Add a newline (or many newlines), maintaining formatting.
   * This function checks whether the buffer already ends with a newline
   * and subtracts it. It only detects at most 1 trailing newline, but this
   * has not been found to be a problem so far.
   */
  newline(i: number = 1, flags = this._flags): void {
    if (i <= 0) return;

    if (flags & (PRINTER_FLAGS.RETAIN_LINES | PRINTER_FLAGS.COMPACT)) {
      return;
    }

    if (flags & PRINTER_FLAGS.CONCISE) {
      this.space();
      return;
    }

    if (i > 2) i = 2; // Max two lines

    if (this._buf._last === charCodes.lineFeed) i--;

    for (let j = 0; j < i; j++) {
      this._newline();
    }
  }

  endsWith(char: number): boolean {
    return this._buf.getLastChar() === char;
  }

  setLastChar(char: number) {
    this._buf._last = char;
  }

  sourceEnd(node: t.Node, columnOffset: number): void {
    const flags = this._flags;
    if (
      flags & PRINTER_FLAGS.PRESERVE_FORMAT ||
      !(flags & (PRINTER_FLAGS.SOURCE_MAPS | PRINTER_FLAGS.RETAIN_LINES))
    ) {
      return;
    }

    const loc = node.loc;
    if (!loc) return;

    const pos = loc.end;
    if (flags & PRINTER_FLAGS.RETAIN_LINES && pos) {
      this.catchUp(pos.line);
    }

    this._buf.sourceWithOffset(pos, loc.filename, columnOffset);
  }

  sourceIdentifierName(identifierName: string, pos?: Pos): void {
    if (!this._buf._canMarkIdName) return;

    const sourcePosition = this._buf._sourcePosition;
    sourcePosition.identifierNamePos = pos;
    sourcePosition.identifierName = identifierName;
  }

  _newline(): void {
    this._buf.appendNewline();
  }

  _catchUpToCurrentToken(
    str: string | number,
    occurrenceCount: number = 0,
  ): void {
    // Assert: this.tokenMap

    const node = this._currentNode!;
    const token = this.tokenMap!.findMatching(node, str, occurrenceCount);
    if (token !== null) this._catchUpTo(token.loc.start);

    if (
      this._printSemicolonBeforeNextToken !== -1 &&
      this._printSemicolonBeforeNextToken === this._buf.getCurrentLine()
    ) {
      this._buf.appendChar(charCodes.semicolon);
    }
    this._printSemicolonBeforeNextToken = -1;
    this._printSemicolonBeforeNextNode = -1;
  }

  _maybeIndent(): void {
    const buf = this._buf;
    if (buf._last === charCodes.lineFeed) buf.appendIndent(this._indent);
  }

  catchUp(line: number) {
    if (!(this._flags & PRINTER_FLAGS.RETAIN_LINES)) return;

    // catch up to this nodes newline if we're behind
    const count = line - this._buf.getCurrentLine();
    if (count > 0 && this._noLineTerminator) {
      // The previous token cannot be followed by a line terminator, such as
      // `async` when a comment in `async *a(\n// c\n) {}` is printed after it
      return;
    }

    for (let i = 0; i < count; i++) {
      this._newline();
    }
  }

  _catchUpStart(loc: Loc) {
    const pos = loc.start;
    if (!pos) return;
    if (this._flags & PRINTER_FLAGS.PRESERVE_FORMAT) {
      this._catchUpTo(pos);
    } else if (this._flags & PRINTER_FLAGS.RETAIN_LINES) {
      this.catchUp(pos.line);
    }
  }

  _catchUpTo({ line, column, index }: Pos) {
    const count = line - this._buf.getCurrentLine();
    if (count > 0 && this._noLineTerminator) {
      // We cannot inject new lines when _noLineTerminator is set
      // to `true`, or we would generate invalid code.
      return;
    }

    for (let i = 0; i < count; i++) {
      this._newline();
    }

    const spacesCount =
      count > 0 ? column : column - this._buf.getCurrentColumn();
    if (spacesCount > 0) {
      const code = this._originalCode;
      let spaces: string | undefined;
      if (code) {
        const start = index - spacesCount;
        const first = code.charCodeAt(start);
        if (first === charCodes.space || first === charCodes.tab) {
          let j = start + 1;
          while (j < index && code.charCodeAt(j) === first) j++;
          if (j === index) {
            spaces =
              first === charCodes.space
                ? getSpaces(spacesCount)
                : code.slice(start, index);
          }
        }
        spaces ??= code.slice(start, index).replace(NON_WHITESPACE_RE, " ");
      } else {
        spaces = getSpaces(spacesCount);
      }
      this._buf.append(spaces, false, true);
      this._buf.setSourcePosition(line, column);
      this._buf._last = charCodes.space;
    }
  }

  printTerminatorless(node: t.Node) {
    /**
     * Set some state that will be modified if a newline has been inserted before any
     * non-space characters.
     *
     * This is to prevent breaking semantics for terminatorless separator nodes. eg:
     *
     *   return foo;
     *
     * returns `foo`. But if we do:
     *
     *   return
     *   foo;
     *
     *  `undefined` will be returned and not `foo` due to the terminator.
     */
    this._noLineTerminator = true;
    this.print(node);
  }

  print(
    node: t.Node | null | undefined,
    noLineTerminatorAfter: boolean = false,
    resetTokenContext: boolean = false,
    // trailingCommentsLineOffset also used to check if called from printJoin
    // it will be ignored if `noLineTerminatorAfter||this._noLineTerminator`
    trailingCommentsLineOffset?: number,
  ) {
    if (node == null) return;

    const prevInnerCommentsState = this._innerCommentsState;
    const innerComments = node.innerComments;
    this._innerCommentsState = innerComments?.length
      ? INNER_COMMENTS_STATE.DISALLOWED
      : INNER_COMMENTS_STATE.PRINTED;

    const type = node.type;

    const flags = this._flags;
    let changedFlags = false;
    if (
      // @ts-expect-error document _compact AST properties
      node._compact
    ) {
      this._flags |= PRINTER_FLAGS.CONCISE;
      changedFlags = true;
    }

    const nodeInfo = generatorInfos[type];
    if (nodeInfo === undefined) {
      throw new ReferenceError(
        `unknown node of type ${JSON.stringify(
          type,
        )} with constructor ${JSON.stringify(node.constructor.name)}`,
      );
    }

    const { print: printMethod, id: nodeId, needsParens } = nodeInfo;

    const parent = this._currentNode;
    const parentId = this._currentTypeId;
    this._currentNode = node;
    this._currentTypeId = nodeId;

    if (flags & PRINTER_FLAGS.PRESERVE_FORMAT) {
      this._printSemicolonBeforeNextToken = this._printSemicolonBeforeNextNode;
    }

    let oldInAux;
    if (flags & PRINTER_FLAGS.AUX_COMMENTS) {
      oldInAux = this._insideAux;
      this._insideAux = node.loc == null;
      this._maybeAddAuxComment(this._insideAux && !oldInAux);
    }

    let oldTokenContext = 0;
    if (resetTokenContext) {
      oldTokenContext = this.tokenContext;
      if (oldTokenContext & TokenContext.forInOrInitHeadAccumulate) {
        this.tokenContext = 0;
      } else {
        oldTokenContext = 0;
      }
    }

    const leading = node.leadingComments;
    let shouldPrintParens = false;
    if (
      (flags & PRINTER_FLAGS.PRESERVE_FORMAT ||
        (flags & PRINTER_FLAGS.RETAIN_FUNCTION_PARENS &&
          nodeId === __node("FunctionExpression")) ||
        // `('use strict'); 010` is not a directive, but `'use strict'; 010` is.
        // Keep the parentheses everywhere with the parent check.
        (nodeId === __node("StringLiteral") &&
          parentId === __node("ExpressionStatement"))) &&
      node.extra?.parenthesized
    ) {
      shouldPrintParens = true;
    } else if (
      parent !== null &&
      ((parentId === __node("NewExpression") &&
        (parent as t.NewExpression).callee === node &&
        newCalleeNeedsParens(node)) ||
        (parentId === __node("Decorator") && decoratorNeedsParens(node)) ||
        (needsParens !== undefined &&
          needsParens(
            node,
            parent,
            parentId!,
            this.tokenContext,
            flags & PRINTER_FLAGS.PRESERVE_FORMAT
              ? this._boundGetRawIdentifier!
              : undefined,
          )))
    ) {
      shouldPrintParens = true;
    }

    if (
      !shouldPrintParens &&
      leading?.length &&
      node.extra?.parenthesized &&
      leading[0].type === "CommentBlock"
    ) {
      switch (parentId) {
        case __node("ExpressionStatement"):
        case __node("VariableDeclarator"):
        case __node("AssignmentExpression"):
        case __node("ReturnStatement"):
          break;
        case __node("CallExpression"):
        case __node("OptionalCallExpression"):
        case __node("NewExpression"):
          // @ts-expect-error checked by parentId
          if (parent.callee !== node) break;
        // falls through
        default:
          shouldPrintParens = true;
      }
    }

    let indentParenthesized = false;
    let printLeadingCommentsAfterNode = false;
    if (
      !shouldPrintParens &&
      this._noLineTerminator &&
      (leading?.some(commentIsNewline) ||
        (flags & PRINTER_FLAGS.RETAIN_LINES &&
          node.loc &&
          node.loc.start.line > this._buf.getCurrentLine()))
    ) {
      if (canBeParenthesized(node)) {
        shouldPrintParens = true;
        indentParenthesized = true;
      } else {
        // The class body in Flow's `class A implements B<T> {}` can neither
        // follow a line terminator nor be wrapped in parentheses
        printLeadingCommentsAfterNode = true;
      }
    }

    let oldNoLineTerminatorAfterNode;
    if (!shouldPrintParens) {
      noLineTerminatorAfter ||=
        this._noLineTerminatorAfterNode !== null &&
        this._noLineTerminatorAfterNode === parent &&
        isLastChild(parent, node);
      if (noLineTerminatorAfter) {
        if (node.trailingComments?.some(commentIsNewline)) {
          if (isExpression(node)) shouldPrintParens = true;
        } else {
          oldNoLineTerminatorAfterNode = this._noLineTerminatorAfterNode;
          this._noLineTerminatorAfterNode = node;
        }
      }
    }

    if (shouldPrintParens) {
      this.token("(");
      if (indentParenthesized) this.indent();
      if (innerComments?.length) {
        this._innerCommentsState = INNER_COMMENTS_STATE.DISALLOWED;
      }
      if (this.tokenContext & TokenContext.forInOrInitHeadAccumulate) {
        oldTokenContext = this.tokenContext;
        this.tokenContext = 0;
      }
      oldNoLineTerminatorAfterNode = this._noLineTerminatorAfterNode;
      this._noLineTerminatorAfterNode = null;
    }

    if (!printLeadingCommentsAfterNode && leading?.length) {
      this._printComments(COMMENT_TYPE.LEADING, leading, node, parent);
    }

    const buf = this._buf;
    const loc =
      !(
        flags &
        (PRINTER_FLAGS.SOURCE_MAPS |
          PRINTER_FLAGS.PRESERVE_FORMAT |
          PRINTER_FLAGS.RETAIN_LINES)
      ) ||
      nodeId === __node("Program") ||
      nodeId === __node("File")
        ? null
        : node.loc;
    if (loc == null) {
      printMethod.call(this, node, parent);
    } else if (!(flags & PRINTER_FLAGS.SOURCE_MAPS)) {
      this._catchUpStart(loc);
      printMethod.call(this, node, parent);
    } else {
      if (
        flags &
        (PRINTER_FLAGS.PRESERVE_FORMAT | PRINTER_FLAGS.RETAIN_LINES)
      ) {
        this._catchUpStart(loc);
      }
      // Certain sourcemap usecases expect mappings to be more accurate than
      // Babel's generic sourcemap handling allows. For now, we special-case
      // identifiers to allow for the primary cases to work.
      // The goal of this line is to ensure that the map output from Babel will
      // have an exact range on identifiers in the output code. Without this
      // line, Babel would potentially include some number of trailing tokens
      // that are printed after the identifier, but before another location has
      // been assigned.
      // This allows tooling like Rollup and Webpack to more accurately perform
      // their own transformations. Most importantly, this allows the import/export
      // transformations performed by those tools to loose less information when
      // applying their own transformations on top of the code and map results
      // generated by Babel itself.
      //
      // The primary example of this is the snippet:
      //
      //   import mod from "mod";
      //   mod();
      //
      // With this line, there will be one mapping range over "mod" and another
      // over "();", where previously it would have been a single mapping.
      buf.source(loc.start, loc.filename);
      const identifierName = loc.identifierName;
      if (identifierName != null) {
        buf._canMarkIdName = false;
        buf._sourcePosition.identifierName = identifierName;
      }
      printMethod.call(this, node, parent);
      if (identifierName != null) {
        buf._canMarkIdName = true;
        const sourcePos = buf._sourcePosition;
        sourcePos.identifierName = undefined;
        sourcePos.identifierNamePos = undefined;
      }
      buf.source(loc.end, loc.filename);
    }

    if (printLeadingCommentsAfterNode && leading) {
      // Flow's `(x): boolean %checks => x`: no line terminator before `=>`
      if (noLineTerminatorAfter) this._noLineTerminator = true;
      this._printComments(COMMENT_TYPE.TRAILING, leading, node);
    }

    if (
      !shouldPrintParens &&
      noLineTerminatorAfter &&
      !this._noLineTerminator
    ) {
      this._noLineTerminator = true;
      trailingCommentsLineOffset = undefined;
    }
    if (innerComments?.length || node.trailingComments?.length) {
      this._printTrailingComments(
        node,
        parent,
        shouldPrintParens ? undefined : trailingCommentsLineOffset,
      );
    } else {
      this._lastCommentLine = 0;
    }
    if (shouldPrintParens) {
      if (indentParenthesized) {
        this.dedent();
        this.newline();
      }
      this.token(")");
      this._noLineTerminator = noLineTerminatorAfter;
    }
    if (oldTokenContext) this.tokenContext = oldTokenContext;

    // end
    this._currentNode = parent;
    this._currentTypeId = parentId;
    if (changedFlags) {
      this._flags = flags;
    }
    if (flags & PRINTER_FLAGS.AUX_COMMENTS) {
      this._insideAux = oldInAux!;
    }

    if (oldNoLineTerminatorAfterNode !== undefined) {
      this._noLineTerminatorAfterNode = oldNoLineTerminatorAfterNode;
    }

    this._innerCommentsState =
      prevInnerCommentsState === INNER_COMMENTS_STATE.PRINTED
        ? INNER_COMMENTS_STATE.PRINTED
        : INNER_COMMENTS_STATE.DISALLOWED;
  }

  _maybeAddAuxComment(enteredPositionlessNode?: boolean) {
    if (enteredPositionlessNode) this._printAuxBeforeComment();
    if (!this._insideAux) this._printAuxAfterComment();
  }

  _printAuxBeforeComment() {
    if (this._printAuxAfterOnNextUserNode) return;
    this._printAuxAfterOnNextUserNode = true;

    const comment = this.format.auxiliaryCommentBefore;
    if (comment) {
      this._printComment(
        {
          type: "CommentBlock",
          value: comment,
        },
        COMMENT_SKIP_NEWLINE.DEFAULT,
      );
    }
  }

  _printAuxAfterComment() {
    if (!this._printAuxAfterOnNextUserNode) return;
    this._printAuxAfterOnNextUserNode = false;

    const comment = this.format.auxiliaryCommentAfter;
    if (comment) {
      this._printComment(
        {
          type: "CommentBlock",
          value: comment,
        },
        COMMENT_SKIP_NEWLINE.DEFAULT,
      );
    }
  }

  getPossibleRaw(
    node:
      | t.StringLiteral
      | t.NumericLiteral
      | t.BigIntLiteral
      | t.DirectiveLiteral
      | t.JSXText,
  ): string | undefined {
    const extra = node.extra;
    if (
      extra?.raw != null &&
      extra.rawValue != null &&
      node.value === extra.rawValue
    ) {
      // @ts-expect-error: The extra.raw of these AST node types must be a string
      return extra.raw;
    }
  }

  printJoin(
    nodes: t.Node[] | undefined | null,
    statement?: boolean,
    indent?: boolean,
    separator?: PrintListOptions["separator"] | null,
    printTrailingSeparator?: boolean | null,
    resetTokenContext?: boolean,
    trailingCommentsLineOffset?: number,
  ) {
    if (!nodes?.length) return;

    const flags = this._flags;

    if (indent == null && flags & PRINTER_FLAGS.RETAIN_LINES) {
      const startLine = nodes[0].loc?.start.line;
      if (startLine != null && startLine !== this._buf.getCurrentLine()) {
        indent = true;
      }
    }

    if (indent) this.indent(flags);

    const len = nodes.length;
    const lineOffset = trailingCommentsLineOffset || 0;
    const printNewlines =
      statement &&
      !(flags & (PRINTER_FLAGS.RETAIN_LINES | PRINTER_FLAGS.COMPACT));

    for (let i = 0; i < len; i++) {
      const node = nodes[i];
      if (node == null) continue;

      // don't add newlines at the beginning of the file
      if (printNewlines && i === 0 && this._buf.hasContent()) {
        this.newline(1, flags);
      }

      this.print(node, false, resetTokenContext, lineOffset);

      if (separator != null) {
        if (i < len - 1) separator.call(this, i, false);
        else if (printTrailingSeparator) separator.call(this, i, true);
      }

      if (printNewlines) {
        const lastCommentLine = this._lastCommentLine;
        if (i + 1 < len && lastCommentLine > 0) {
          const offset = (nodes[i + 1].loc?.start.line || 0) - lastCommentLine;
          if (offset >= 0) {
            this.newline(offset || 1, flags);
            continue;
          }
        }
        this.newline(1, flags);
      }
    }

    if (indent) this.dedent(flags);
  }

  printAndIndentOnComments(node: t.Node) {
    const indent = node.leadingComments && node.leadingComments.length > 0;
    if (indent) this.indent();
    this.print(node);
    if (indent) this.dedent();
  }

  printBlock(body: t.Statement) {
    if (body.type !== "EmptyStatement") {
      this.space();
    }

    this.print(body);
  }

  _printTrailingComments(
    node: t.Node,
    parent?: t.Node | null,
    lineOffset?: number,
  ) {
    const { innerComments, trailingComments } = node;
    // We print inner comments here, so that if for some reason they couldn't
    // be printed in earlier locations they are still printed *somewhere*,
    // even if at the end of the node.
    if (innerComments?.length) {
      this._printComments(
        COMMENT_TYPE.TRAILING,
        innerComments,
        node,
        parent,
        lineOffset,
      );
    }
    if (trailingComments?.length) {
      this._printComments(
        COMMENT_TYPE.TRAILING,
        trailingComments,
        node,
        parent,
        lineOffset,
      );
    } else {
      this._lastCommentLine = 0;
    }
  }

  _maybePrintInnerComments(
    nextTokenStr: string | number,
    nextTokenOccurrenceCount?: number,
  ) {
    const state = this._innerCommentsState;
    switch (state & INNER_COMMENTS_STATE.MASK) {
      case INNER_COMMENTS_STATE.DISALLOWED:
        this._innerCommentsState =
          INNER_COMMENTS_STATE.ALLOWED | INNER_COMMENTS_STATE.WITH_INDENT;
        return;
      case INNER_COMMENTS_STATE.ALLOWED:
        this.printInnerComments(
          (state & INNER_COMMENTS_STATE.WITH_INDENT) > 0,
          this.tokenMap?.findMatching(
            this._currentNode!,
            nextTokenStr,
            nextTokenOccurrenceCount,
          ),
        );
    }
  }

  printInnerComments(indent = true, nextToken?: Token | null) {
    const node = this._currentNode!;
    const comments = node.innerComments;
    if (!comments?.length) {
      this._innerCommentsState = INNER_COMMENTS_STATE.PRINTED;
      return;
    }

    const hasSpace = this.endsWith(charCodes.space);
    if (indent) this.indent();

    switch (
      this._printComments(
        COMMENT_TYPE.INNER,
        comments,
        node,
        undefined,
        undefined,
        nextToken,
      )
    ) {
      case PRINT_COMMENTS_RESULT.PRINTED_ALL:
        this._innerCommentsState = INNER_COMMENTS_STATE.PRINTED;
      // falls through
      case PRINT_COMMENTS_RESULT.PRINTED_SOME:
        if (hasSpace) this.space();
    }

    if (indent) this.dedent();
  }

  noIndentInnerCommentsHere() {
    this._innerCommentsState &= ~INNER_COMMENTS_STATE.WITH_INDENT;
  }

  printSequence(
    nodes: t.Node[],
    indent?: boolean,
    resetTokenContext?: boolean,
    trailingCommentsLineOffset?: number,
  ) {
    this.printJoin(
      nodes,
      true,
      indent ?? false,
      undefined,
      undefined,
      resetTokenContext,
      trailingCommentsLineOffset,
    );
  }

  printList(
    items: t.Node[] | null | undefined,
    printTrailingSeparator?: boolean | null,
    statement?: boolean,
    indent?: boolean,
    separator?: PrintListOptions["separator"],
    resetTokenContext?: boolean,
  ) {
    this.printJoin(
      items,
      statement,
      indent,
      separator ?? commaSeparator,
      printTrailingSeparator,
      resetTokenContext,
    );
  }

  shouldPrintTrailingComma(listEnd: string | number): boolean | null {
    const tokenMap = this.tokenMap;
    if (tokenMap === null) return null;

    const listEndIndex = tokenMap.findLastMatchingIndex(
      this._currentNode!,
      typeof listEnd === "number" ? String.fromCharCode(listEnd) : listEnd,
    );
    if (listEndIndex <= 0) return null;
    return tokenMap.matchesOriginal(this._tokens![listEndIndex - 1], ",");
  }

  // Returns `PRINT_COMMENT_HINT.DEFER` if the comment cannot be printed in this position due to
  // line terminators, signaling that the print comments loop can stop and
  // resume printing comments at the next possible position. This happens when
  // printing inner comments, since if we have an inner comment with a multiline
  // there is at least one inner position where line terminators are allowed.
  _shouldPrintComment(
    comment: t.Comment,
    nextToken?: Token | null,
  ): PRINT_COMMENT_HINT {
    // Some plugins (such as flow-strip-types) use this to mark comments as removed using the AST-root 'comments' property,
    // where they can't manually mutate the AST node comment lists.
    if (comment.ignore) return PRINT_COMMENT_HINT.SKIP;

    if (this._printedComments.has(comment)) return PRINT_COMMENT_HINT.SKIP;

    if (
      this._noLineTerminator &&
      HAS_NEWLINE_OR_BLOCK_COMMENT_END.test(comment.value)
    ) {
      return PRINT_COMMENT_HINT.DEFER;
    }

    if (nextToken && this.tokenMap) {
      const commentTok = this.tokenMap.findByValue(
        this._currentNode!,
        comment.value,
      );
      if (commentTok && commentTok.start > nextToken.start) {
        return PRINT_COMMENT_HINT.DEFER;
      }
    }

    this._printedComments.add(comment);

    if (!this.format.shouldPrintComment(comment.value)) {
      return PRINT_COMMENT_HINT.SKIP;
    }

    return PRINT_COMMENT_HINT.ALLOW;
  }

  _printComment(comment: t.Comment, skipNewLines: COMMENT_SKIP_NEWLINE) {
    const noLineTerminator = this._noLineTerminator;
    const isBlockComment = comment.type === "CommentBlock";

    // Add a newline before and after a block comment, unless explicitly
    // disallowed
    const printNewLines =
      isBlockComment &&
      skipNewLines !== COMMENT_SKIP_NEWLINE.ALL &&
      !noLineTerminator;

    if (
      printNewLines &&
      this._buf.hasContent() &&
      skipNewLines !== COMMENT_SKIP_NEWLINE.LEADING
    ) {
      this.newline(1);
    }

    switch (this._buf.getLastChar()) {
      // Avoid converting a / operator into a line comment by appending /* to it
      case charCodes.slash:
        this._buf.queue(charCodes.space);
      // falls through
      case charCodes.leftSquareBracket:
      case charCodes.leftCurlyBrace:
      case charCodes.leftParenthesis:
        break;

      default:
        this.space();
    }

    let val;
    if (isBlockComment) {
      val = `/*${comment.value}*/`;
      const flags = this._flags;
      if (
        !(flags & (PRINTER_FLAGS.COMPACT | PRINTER_FLAGS.PRESERVE_FORMAT)) &&
        comment.value.includes("\n")
      ) {
        const offset = comment.loc?.start.column;
        if (offset) {
          const newlineRegex = (commentIndentRegexes[offset] ??= new RegExp(
            "\\n\\s{1," + offset + "}",
            "g",
          ));
          val = val.replace(newlineRegex, "\n");
        }
        if (!(flags & PRINTER_FLAGS.CONCISE)) {
          const retainLines = (flags & PRINTER_FLAGS.RETAIN_LINES) !== 0;
          let indentSize = retainLines ? 0 : this._buf.getCurrentColumn();

          if (retainLines || this.endsWith(charCodes.lineFeed)) {
            indentSize += this._indent;
          }

          if (indentSize > 0) {
            val = val.replace(/\n(?!$)/g, `\n${getSpaces(indentSize)}`);
          }
        }
      }
    } else if (!noLineTerminator) {
      val = `//${comment.value}`;
    } else {
      // It was a single-line comment, so it's guaranteed to not
      // contain newlines and it can be safely printed as a block
      // comment.
      val = `/*${comment.value}*/`;
    }

    if (comment.loc) {
      this._catchUpStart(comment.loc);
      this._buf.source(comment.loc.start, comment.loc.filename);
    }
    this._maybeIndent();
    this._buf.append(val, isBlockComment);

    if (!isBlockComment && !noLineTerminator) {
      this._newline();
    }

    if (printNewLines && skipNewLines !== COMMENT_SKIP_NEWLINE.TRAILING) {
      this.newline(1);
    }
  }

  _printComments(
    type: COMMENT_TYPE,
    comments: t.Comment[],
    node: t.Node,
    parent?: t.Node | null,
    lineOffset: number = 0,
    nextToken?: Token | null,
  ): PRINT_COMMENTS_RESULT {
    const nodeLoc = node.loc;
    const len = comments.length;
    let hasLoc = !!nodeLoc;
    const nodeStartLine = hasLoc ? nodeLoc!.start.line : 0;
    const nodeEndLine = hasLoc ? nodeLoc!.end.line : 0;
    let lastLine = 0;
    let leadingCommentNewline = 0;

    const { _noLineTerminator, _flags } = this;

    for (let i = 0; i < len; i++) {
      const comment = comments[i];

      const shouldPrint = this._shouldPrintComment(comment, nextToken);
      if (shouldPrint === PRINT_COMMENT_HINT.DEFER) {
        return i === 0
          ? PRINT_COMMENTS_RESULT.PRINTED_NONE
          : PRINT_COMMENTS_RESULT.PRINTED_SOME;
      }
      if (hasLoc && comment.loc && shouldPrint === PRINT_COMMENT_HINT.ALLOW) {
        const commentStartLine = comment.loc.start.line;
        const commentEndLine = comment.loc.end.line;
        if (type === COMMENT_TYPE.LEADING) {
          let offset = 0;
          if (i === 0) {
            // Because currently we cannot handle blank lines before leading comments,
            // we always wrap before and after multi-line comments.
            if (
              this._buf.hasContent() &&
              (comment.type === "CommentLine" ||
                commentStartLine !== commentEndLine)
            ) {
              offset = leadingCommentNewline = 1;
            }
          } else {
            offset = commentStartLine - lastLine;
          }
          lastLine = commentEndLine;

          if (offset > 0 && !_noLineTerminator) {
            this.newline(offset, _flags);
          }
          this._printComment(comment, COMMENT_SKIP_NEWLINE.ALL);

          if (i + 1 === len) {
            const count = Math.max(
              nodeStartLine - lastLine,
              leadingCommentNewline,
            );
            if (count > 0 && !_noLineTerminator) {
              this.newline(count, _flags);
            }
            lastLine = nodeStartLine;
          }
        } else if (type === COMMENT_TYPE.INNER) {
          const offset =
            commentStartLine - (i === 0 ? nodeStartLine : lastLine);
          lastLine = commentEndLine;

          if (offset > 0 && !_noLineTerminator) {
            this.newline(offset, _flags);
          }
          this._printComment(comment, COMMENT_SKIP_NEWLINE.ALL);

          if (i + 1 === len) {
            const count = Math.min(1, nodeEndLine - lastLine);
            if (count > 0 && !_noLineTerminator) {
              this.newline(count, _flags);
            }
            lastLine = nodeEndLine;
          }
        } else {
          const offset =
            commentStartLine - (i === 0 ? nodeEndLine - lineOffset : lastLine);
          lastLine = commentEndLine;

          if (offset > 0 && !_noLineTerminator) {
            this.newline(offset, _flags);
          }
          this._printComment(comment, COMMENT_SKIP_NEWLINE.ALL);
        }
      } else {
        hasLoc = false;
        if (shouldPrint !== PRINT_COMMENT_HINT.ALLOW) {
          continue;
        }

        if (len === 1) {
          const singleLine = comment.loc
            ? comment.loc.start.line === comment.loc.end.line
            : !HAS_NEWLINE.test(comment.value);

          const shouldSkipNewline =
            singleLine &&
            !isStatement(node) &&
            parent?.type !== "ClassBody" &&
            parent?.type !== "TSInterfaceBody" &&
            node.type !== "TSEnumMember";

          if (type === COMMENT_TYPE.LEADING) {
            this._printComment(
              comment,
              (shouldSkipNewline && node.type !== "ObjectExpression") ||
                (singleLine && isFunction(parent) && parent.body === node)
                ? COMMENT_SKIP_NEWLINE.ALL
                : COMMENT_SKIP_NEWLINE.DEFAULT,
            );
          } else if (shouldSkipNewline && type === COMMENT_TYPE.TRAILING) {
            this._printComment(comment, COMMENT_SKIP_NEWLINE.ALL);
          } else {
            this._printComment(comment, COMMENT_SKIP_NEWLINE.DEFAULT);
          }
        } else if (
          type === COMMENT_TYPE.INNER &&
          !(node.type === "ObjectExpression" && node.properties.length > 1) &&
          node.type !== "ClassBody" &&
          node.type !== "TSInterfaceBody"
        ) {
          // class X {
          //   /*:: a: number*/
          //   /*:: b: ?string*/
          // }

          this._printComment(
            comment,
            i === 0
              ? COMMENT_SKIP_NEWLINE.LEADING
              : i === len - 1
                ? COMMENT_SKIP_NEWLINE.TRAILING
                : COMMENT_SKIP_NEWLINE.DEFAULT,
          );
        } else {
          this._printComment(comment, COMMENT_SKIP_NEWLINE.DEFAULT);
        }
      }
    }

    if (type === COMMENT_TYPE.TRAILING && hasLoc && lastLine) {
      this._lastCommentLine = lastLine;
    }
    return PRINT_COMMENTS_RESULT.PRINTED_ALL;
  }
}

export default Printer;

function commaSeparator(this: Printer, occurrenceCount: number, last: boolean) {
  this.tokenChar(charCodes.comma, occurrenceCount);
  if (!last) this.space();
}
