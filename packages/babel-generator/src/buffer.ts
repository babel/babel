import type SourceMap from "./source-map.ts";
import type { SourceLocation } from "@babel/types";

import * as charcodes from "charcodes";

export type Loc = SourceLocation;
export type Pos = SourceLocation["start"];

export const enum LAST_CHAR_KINDS {
  EMPTY = 0,
  NORMAL = -1,
  INTEGER = -2,
  WORD = -3,
  // The `>` closing the type arguments of an instantiation expression
  TS_INSTANTIATION_TYPE_ARGUMENTS = -4,
}

type SourcePosition = {
  line: number | undefined;
  column: number | undefined;
  identifierName: string | undefined;
  identifierNamePos: Pos | undefined;
  filename: string | undefined;
};

const spaces: string[] = [];
for (let i = 0; i < 64; i++) {
  spaces.push(" ".repeat(i));
}

export function getSpaces(count: number): string {
  return count < 64 ? spaces[count] : " ".repeat(count);
}

export default class Buffer {
  constructor(map: SourceMap | null) {
    this._map = map;
  }

  _map: SourceMap | null = null;
  _buf = "";
  _str = "";
  _appendCount = 0;
  _last = 0;
  _canMarkIdName = true;
  _queuedChar: typeof charcodes.space | typeof charcodes.semicolon | 0 = 0;

  _line = 1;
  _column = 0;
  _sourcePosition: SourcePosition = {
    identifierName: undefined,
    identifierNamePos: undefined,
    line: undefined,
    column: undefined,
    filename: undefined,
  };

  /**
   * Get the final string output from the buffer, along with the sourcemap if one exists.
   */

  get() {
    const { _map, _last } = this;
    if (this._queuedChar !== charcodes.space) {
      this._flush();
    }

    // Whatever trim is used here should not execute a regex against the
    // source string since it may be arbitrarily large after all transformations
    const code =
      _last === charcodes.lineFeed
        ? (this._buf + this._str).trimEnd()
        : this._buf + this._str;

    // Creating objects with getters is expensive.
    if (_map === null) {
      return {
        code: code,
        decodedMap: undefined,
        map: null,
        rawMappings: undefined,
      };
    }

    const result = {
      code: code,
      // Decoded sourcemap is free to generate.
      decodedMap: _map.getDecoded(),
      // Encoding the sourcemap is moderately CPU expensive.
      get map() {
        const resultMap = _map.get();
        result.map = resultMap;
        return resultMap;
      },
      set map(value) {
        Object.defineProperty(result, "map", { value, writable: true });
      },
      // Retrieving the raw mappings is very memory intensive.
      get rawMappings() {
        const mappings = _map.getRawMappings();
        result.rawMappings = mappings;
        return mappings;
      },
      set rawMappings(value) {
        Object.defineProperty(result, "rawMappings", { value, writable: true });
      },
    };

    return result;
  }

  /**
   * Add a string to the buffer that cannot be reverted.
   */

  append(
    str: string,
    maybeNewline: boolean,
    ignoreMapping: boolean = false,
  ): void {
    this._flush();
    this._append(str, maybeNewline, ignoreMapping);
  }

  appendIndent(indent: number): void {
    if (indent <= 0) return;

    this._last = LAST_CHAR_KINDS.NORMAL;
    this._str += getSpaces(indent);
    const map = this._map;
    // `appendIndent` is only called on a newly incremented line, where a
    // sourceless `mark` is a no-op unless range mappings are enabled.
    if (map !== null && map._allowRangeMappings) {
      map.mark(this._line, this._column, null);
    }
    this._column += indent;
  }

  appendChar(char: number): void {
    this._flush();
    this._appendChar(char);
  }

  appendNewline(): void {
    const queuedChar = this._queuedChar;
    if (queuedChar !== 0) {
      // Drop trailing spaces when a newline is inserted.
      if (queuedChar !== charcodes.space) {
        this._appendChar(queuedChar);
      }
      this._queuedChar = 0;
    }
    this._last = charcodes.lineFeed;
    this._str += "\n";
    this._line++;
    this._column = 0;
  }

  /**
   * Add a string to the buffer than can be reverted.
   */
  queue(char: typeof charcodes.space | typeof charcodes.semicolon): void {
    this._flush();
    this._queuedChar = char;
    this._last = LAST_CHAR_KINDS.NORMAL;
  }

  _flush(): void {
    const queuedChar = this._queuedChar;
    if (queuedChar !== 0) {
      this._appendChar(queuedChar);
      this._queuedChar = 0;
    }
  }

  _appendChar(char: number): void {
    this._last = char;
    this._str += String.fromCharCode(char);
    if (this._map !== null) {
      this._markChar(char);
    }
    this._column++;
  }

  _markChar(char: number): void {
    const isSpace = char === charcodes.space;
    const sourcePos = this._sourcePosition;
    this._map!.mark(
      this._line,
      this._column,
      null,
      sourcePos.line,
      sourcePos.column,
      isSpace ? undefined : sourcePos.identifierName,
      isSpace ? undefined : sourcePos.identifierNamePos,
      sourcePos.filename,
    );
    if (!isSpace && this._canMarkIdName) {
      sourcePos.identifierName = undefined;
      sourcePos.identifierNamePos = undefined;
    }
  }

  _append(str: string, maybeNewline: boolean, ignoreMapping: boolean): void {
    this._last = LAST_CHAR_KINDS.NORMAL;

    if (++this._appendCount > 4096) {
      // eslint-disable-next-line @typescript-eslint/no-unused-expressions
      +this._str; // Unexplainable huge performance boost. Ref: https://github.com/davidmarkclements/flatstr License: MIT
      this._buf += this._str;
      this._str = str;
      this._appendCount = 0;
    } else {
      this._str += str;
    }

    if (maybeNewline) {
      this._trackNewlines(str, ignoreMapping);
    } else {
      if (this._map !== null && !ignoreMapping) {
        this._markString(str);
      }
      this._column += str.length;
    }
  }

  _markString(str: string): void {
    const sourcePos = this._sourcePosition;
    const { line, column, identifierName, identifierNamePos, filename } =
      sourcePos;
    if (
      (identifierName != null || identifierNamePos != null) &&
      this._canMarkIdName
    ) {
      sourcePos.identifierName = undefined;
      sourcePos.identifierNamePos = undefined;
    }
    this._map!.mark(
      this._line,
      this._column,
      str,
      line,
      column,
      identifierName,
      identifierNamePos,
      filename,
    );
  }

  _trackNewlines(str: string, ignoreMapping: boolean): void {
    const len = str.length;
    const map = ignoreMapping ? null : this._map;

    // Search for newline chars. We search only for `\n`, since both `\r` and
    // `\r\n` are normalized to `\n` during parse. We exclude `\u2028` and
    // `\u2029` for performance reasons, they're so uncommon that it's probably
    // ok. It's also unclear how other sourcemap utilities handle them...
    let i = str.indexOf("\n");
    let last = 0;

    if (map === null) {
      while (i !== -1) {
        this._line++;
        this._column = 0;
        last = i + 1;
        i = str.indexOf("\n", last);
      }
      this._column += len - last;
      return;
    }

    const sourcePos = this._sourcePosition;
    let line = sourcePos.line;
    const filename = sourcePos.filename;

    // If the string starts with a newline char, then adding a mark is redundant.
    // This catches both "no newlines" and "newline after several chars".
    if (i !== 0) {
      this._markString(str);
    } else if (this._canMarkIdName) {
      sourcePos.identifierName = undefined;
      sourcePos.identifierNamePos = undefined;
    }

    // Now, find each remaining newline char in the string.
    while (i !== -1) {
      this._line++;
      this._column = 0;
      last = i + 1;

      // We mark the start of each line, which happens directly after this newline char
      // unless this is the last char.
      // When manually adding multi-line content (such as a comment), `line` will be `undefined`.
      if (last < len && line !== undefined) {
        line++;
        map.mark(
          this._line,
          this._column,
          str,
          line,
          0,
          undefined,
          undefined,
          filename,
        );
      }
      i = str.indexOf("\n", last);
    }
    this._column += len - last;
  }

  removeLastSemicolon(): void {
    if (this._queuedChar === charcodes.semicolon) {
      this._queuedChar = 0;
    }
  }

  getLastChar(): number {
    const queuedChar = this._queuedChar;
    return queuedChar !== 0 ? queuedChar : this._last;
  }

  hasContent(): boolean {
    return this._last !== 0; /*|| this._queuedChar !== 0*/
  }

  /**
   * Sets a given position as the current source location so generated code after this call
   * will be given this position in the sourcemap.
   */

  source(pos: Pos | null | undefined, filename: string | undefined): void {
    if (this._map === null) return;
    this._flush();
    if (pos != null) {
      // Since this is called extremely often, we reuse the same _sourcePosition
      // object for the whole lifetime of the buffer.
      const col = pos.column;
      const target = this._sourcePosition;
      target.line = pos.line;
      target.column = col < 0 ? 0 : col;
      target.filename = filename;
    }
  }

  sourceWithOffset(
    pos: Pos | null | undefined,
    filename: string | undefined,
    columnOffset: number,
  ): void {
    if (this._map === null) return;
    this._flush();
    if (pos != null) {
      const col = pos.column + columnOffset;
      const target = this._sourcePosition;
      target.line = pos.line;
      // TODO: Fix https://github.com/babel/babel/issues/15712 in downstream
      target.column = col > 0 ? col : 0;
      target.filename = filename;
    }
  }

  setSourcePosition(line: number, column: number): void {
    const target = this._sourcePosition;
    target.line = line;
    target.column = column;
  }

  getCurrentColumn(): number {
    return this._column + (this._queuedChar ? 1 : 0);
  }

  getCurrentLine(): number {
    return this._line;
  }
}
