import {
  GenMapping,
  addSegment,
  maybeAddSegment,
  setRangeSegment,
  setSourceContent,
  allMappings,
  toEncodedMap,
  toDecodedMap,
} from "@jridgewell/gen-mapping";

import type {
  EncodedSourceMap,
  DecodedSourceMap,
  Mapping,
} from "@jridgewell/gen-mapping";

import type { SourceMapInput } from "@jridgewell/trace-mapping";
import { originalPositionFor, TraceMap } from "@jridgewell/trace-mapping";

type RangeSlot = {
  generatedLine: number;
  generatedColumn: number;
  source: string;
  originalLine: number;
  originalColumn: number;
};

function createRangeSlot(): RangeSlot {
  return {
    generatedLine: 0,
    generatedColumn: 0,
    source: "",
    originalLine: 0,
    originalColumn: 0,
  };
}

function copySlot(dst: RangeSlot, src: RangeSlot) {
  dst.generatedLine = src.generatedLine;
  dst.generatedColumn = src.generatedColumn;
  dst.source = src.source;
  dst.originalLine = src.originalLine;
  dst.originalColumn = src.originalColumn;
}

function setSlot(
  dst: RangeSlot,
  generatedLine: number,
  generatedColumn: number,
  source: string,
  originalLine: number,
  originalColumn: number,
) {
  dst.generatedLine = generatedLine;
  dst.generatedColumn = generatedColumn;
  dst.source = source;
  dst.originalLine = originalLine;
  dst.originalColumn = originalColumn;
}

function isRangeCandidate(prev: RangeSlot, next: RangeSlot): boolean {
  if (prev.source !== next.source) return false;

  const generatedLineDelta = next.generatedLine - prev.generatedLine;
  const generatedColumnDelta =
    generatedLineDelta === 0
      ? next.generatedColumn - prev.generatedColumn
      : next.generatedColumn;

  const originalLineDelta = next.originalLine - prev.originalLine;
  const originalColumnDelta =
    originalLineDelta === 0
      ? next.originalColumn - prev.originalColumn
      : next.originalColumn;

  return (
    generatedLineDelta >= 0 &&
    originalColumnDelta >= 0 &&
    generatedLineDelta === originalLineDelta &&
    generatedColumnDelta === originalColumnDelta
  );
}

/**
 * Build a sourcemap.
 */

export default class SourceMap {
  private _map: GenMapping;
  private _rawMappings: Mapping[] | undefined;
  private _sourceFileName: string | undefined;

  // Data about the last segment added to the map, used to skip redundant
  // segments without going through @jridgewell/gen-mapping. A segment is
  // redundant when it is identical to the previous one on the same generated
  // line (or, for a sourceless segment, when it starts a generated line or
  // follows another sourceless segment). Only used when range mappings are
  // disabled.
  // Any real line is > 0, so init to 0 is fine.
  private _lastGenLine = 0;
  private _lastSourceLine = 0;
  private _lastSourceColumn = 0;
  // null means that the last segment was sourceless.
  private _lastSource: string | null = null;
  private _lastName: string | null = null;

  private _lastFilename: string | null = null;
  private _lastNormalizedFilename: string | null = null;

  private _inputMap: TraceMap | null = null;

  // Reusable pre-allocated slots for range mapping buffering (zero per-mark
  // allocations; generatedLine === 0 means the slot is empty):
  // - buf0 is the start of the range we are building;
  // - buf1 is its current end: it has the same offset as buf0 in both
  //   the generated and the original code. Every following mapping that also
  //   has that offset overwrites it in place, extending the range;
  // - buf2 is a mapping on a new generated line, with the same original
  //   position as the last buffered one. It is dropped if the next mapping
  //   extends the range, as the range then covers it, and buffered otherwise;
  // - cur holds the incoming mapping while being routed into buf0/buf1/buf2.
  #buf0: RangeSlot | null = null;
  #buf1: RangeSlot | null = null;
  #buf2: RangeSlot | null = null;
  #cur: RangeSlot | null = null;
  #droppedMappingForRange = false;

  public _allowRangeMappings: boolean;

  constructor(
    opts: {
      filename?: string;
      sourceFileName?: string;
      sourceRoot?: string;
      inputSourceMap?: SourceMapInput;
      sourceMapRanges?: boolean;
    },
    code: string | Record<string, string> | null | undefined,
  ) {
    const map = (this._map = new GenMapping({ sourceRoot: opts.sourceRoot }));
    this._sourceFileName = opts.sourceFileName?.replace(/\\/g, "/");
    this._rawMappings = undefined;
    this._allowRangeMappings = opts.sourceMapRanges ?? false;

    if (opts.inputSourceMap) {
      if (this._allowRangeMappings) {
        this._allowRangeMappings = false;
        console.warn(
          "[BABEL] Note: The code generator has disabled source map ranges " +
            `for ${opts.filename ?? "the generated code"}, because they ` +
            "cannot be used together with `inputSourceMap` yet.",
        );
      }

      this._inputMap = new TraceMap(opts.inputSourceMap);
      const resolvedSources = this._inputMap.resolvedSources;
      if (resolvedSources.length) {
        for (let i = 0; i < resolvedSources.length; i++) {
          setSourceContent(
            map,
            resolvedSources[i],
            // @ts-expect-error FIXME: this._inputMap.sourcesContent?.[i] may be undefined, which is not acceptable by setSourceContent
            this._inputMap.sourcesContent?.[i],
          );
        }
      }
    }

    if (this._allowRangeMappings) {
      this.#buf0 = createRangeSlot();
      this.#buf1 = createRangeSlot();
      this.#buf2 = createRangeSlot();
      this.#cur = createRangeSlot();
    }

    if (typeof code === "string" && !opts.inputSourceMap) {
      setSourceContent(map, this._sourceFileName!, code);
    } else if (code && typeof code === "object") {
      for (const sourceFileName of Object.keys(code)) {
        setSourceContent(
          map,
          sourceFileName.replace(/\\/g, "/"),
          code[sourceFileName],
        );
      }
    }
  }

  /**
   * Get the sourcemap.
   */
  get(): EncodedSourceMap {
    this.#flushBuffer();
    const encoded = toEncodedMap(this._map);
    // TODO(Babel 9): Remove this fallback.
    encoded.ignoreList ??= [];
    return encoded;
  }

  getDecoded(): DecodedSourceMap {
    this.#flushBuffer();
    const decoded = toDecodedMap(this._map);
    // TODO(Babel 9): Remove this fallback.
    decoded.ignoreList ??= [];
    return decoded;
  }

  getRawMappings(): Mapping[] {
    this.#flushBuffer();
    return (this._rawMappings ||= allMappings(this._map));
  }

  /**
   * Mark the current generated position with a source position. May also be passed null line/column
   * values to insert a mapping to nothing.
   */

  mark(
    generatedLine: number,
    generatedColumn: number,
    generatedIdentifierName: string | null,
    line?: number,
    column?: number,
    identifierName?: string | null,
    identifierNamePos?: { line: number; column: number },
    filename?: string | null,
  ) {
    let source: string | null | undefined = null;
    let originalLine = 0;
    let originalColumn = 0;

    if (line != null) {
      if (this._inputMap !== null) {
        // This is the lookup for this mark
        const originalMapping = originalPositionFor(this._inputMap, {
          line,
          column: column!,
        });

        // Prefer the original name from the input sourcemap when marking an
        // identifier token at the same column, or when marking a related
        // token such as `(` via identifierNamePos.
        if (
          originalMapping.name &&
          (identifierNamePos ||
            (identifierName != null && originalMapping.column === column))
        ) {
          identifierName = originalMapping.name;
        } else if (identifierNamePos) {
          // Maybe we're marking a `(` and the input map already had a name attached there,
          // or we're marking a `(` and the sourcemap spanned a `foo(`,
          // or we're marking an identifier, etc.
          // We're trying to mark a `(` (as that's the only thing that provides
          // an identifierNamePos currently), and we the AST had an identifier attached.
          // Lookup its original name.
          const originalIdentifierMapping = originalPositionFor(
            this._inputMap,
            identifierNamePos,
          );
          if (originalIdentifierMapping.name) {
            identifierName = originalIdentifierMapping.name;
          }
        }

        source = originalMapping.source;
        originalLine = originalMapping.line!;
        originalColumn = originalMapping.column!;
      } else {
        source = filename
          ? this._normalizeFilename(filename)
          : this._sourceFileName;
        originalLine = line;
        originalColumn = column!;
      }
    }

    if (this._allowRangeMappings) {
      this._rawMappings = undefined;
      this.#markWithRanges(
        generatedLine,
        generatedColumn,
        identifierName != null && identifierName !== generatedIdentifierName
          ? identifierName
          : null,
        source,
        originalLine,
        originalColumn,
      );
      return;
    }

    const sameLine = generatedLine === this._lastGenLine;

    if (!source) {
      if (!sameLine || this._lastSource === null) return;
      this._lastSource = null;
      this._rawMappings = undefined;
      addSegment(this._map, generatedLine - 1, generatedColumn);
      return;
    }

    const name =
      identifierName != null && identifierName !== generatedIdentifierName
        ? identifierName || null
        : null;

    if (
      sameLine &&
      source === this._lastSource &&
      originalLine === this._lastSourceLine &&
      originalColumn === this._lastSourceColumn &&
      name === this._lastName
    ) {
      return;
    }

    this._lastGenLine = generatedLine;
    this._lastSource = source;
    this._lastSourceLine = originalLine;
    this._lastSourceColumn = originalColumn;
    this._lastName = name;
    this._rawMappings = undefined;

    addSegment(
      this._map,
      generatedLine - 1,
      generatedColumn,
      source,
      originalLine - 1,
      originalColumn,
      name,
    );
  }

  #maybeAddSegment(
    generatedLine: number,
    generatedColumn: number,
    source: string | null | undefined,
    originalLine: number,
    originalColumn: number,
    name: string | null,
  ) {
    if (!source) {
      maybeAddSegment(this._map, generatedLine - 1, generatedColumn);
    } else {
      maybeAddSegment(
        this._map,
        generatedLine - 1,
        generatedColumn,
        source,
        originalLine - 1,
        originalColumn,
        name,
      );
    }
  }

  #commitSlot(slot: RangeSlot, isRange: boolean) {
    this.#maybeAddSegment(
      slot.generatedLine,
      slot.generatedColumn,
      slot.source,
      slot.originalLine,
      slot.originalColumn,
      null,
    );
    if (isRange) {
      setRangeSegment(this._map, slot.generatedLine - 1, slot.generatedColumn);
    }
  }

  #markWithRanges(
    generatedLine: number,
    generatedColumn: number,
    name: string | null,
    source: string | null | undefined,
    originalLine: number,
    originalColumn: number,
  ) {
    // Sourceless segments can end a mapping but cannot start a range.
    // Named mappings must keep their own segment to preserve the name.
    if (!source || name !== null) {
      this.#flushBuffer();
      this.#maybeAddSegment(
        generatedLine,
        generatedColumn,
        source,
        originalLine,
        originalColumn,
        name,
      );
      return;
    }

    const buf0 = this.#buf0!;
    const buf1 = this.#buf1!;
    const buf2 = this.#buf2!;
    const cur = this.#cur!;

    if (buf2.generatedLine !== 0) {
      setSlot(
        cur,
        generatedLine,
        generatedColumn,
        source,
        originalLine,
        originalColumn,
      );
      const prevBefore = buf1.generatedLine !== 0 ? buf1 : buf0;
      if (isRangeCandidate(prevBefore, cur)) {
        // The range we are building covers buf2, so we can drop it.
        this.#droppedMappingForRange = true;
      } else {
        this.#bufferSlot(buf2);
      }
      buf2.generatedLine = 0;
    }

    // Unnamed marks whose source position matches the most recent buffered
    // mark are usually redundant.
    const prev =
      buf1.generatedLine !== 0 ? buf1 : buf0.generatedLine !== 0 ? buf0 : null;
    if (
      prev !== null &&
      prev.source === source &&
      prev.originalLine === originalLine &&
      prev.originalColumn === originalColumn
    ) {
      // On the same generated line, gen-mapping would skip it anyway.
      if (prev.generatedLine === generatedLine) return;
      // On a different generated line, it is only redundant if the range
      // that we are building ends up covering it: we only know that once
      // we see the next mapping, so keep it in buf2 until then.
      setSlot(
        buf2,
        generatedLine,
        generatedColumn,
        source,
        originalLine,
        originalColumn,
      );
      return;
    }

    setSlot(
      cur,
      generatedLine,
      generatedColumn,
      source,
      originalLine,
      originalColumn,
    );
    this.#bufferSlot(cur);
  }

  #bufferSlot(next: RangeSlot) {
    // We keep up to two mappings buffered before committing them to the
    // underlying map. This lets us detect consecutive range candidate mappings and
    // collapse them into a single range mapping: buf0 is the candidate
    // "range start", buf1 (when present) is the candidate "range close",
    // and any subsequent range candidate mapping replaces buf1 to extend the range.
    const buf0 = this.#buf0!;
    if (buf0.generatedLine === 0) {
      copySlot(buf0, next);
      return;
    }

    const buf1 = this.#buf1!;
    if (buf1.generatedLine === 0) {
      if (isRangeCandidate(buf0, next)) {
        copySlot(buf1, next);
      } else {
        this.#commitSlot(buf0, false);
        copySlot(buf0, next);
      }
      return;
    }

    if (isRangeCandidate(buf1, next)) {
      // Extend the open range: drop the old close, keep the new one as the
      // range close so the pair (buf0, buf1) still spans range candidate code.
      // `source` already matches `buf1`.
      buf1.generatedLine = next.generatedLine;
      buf1.generatedColumn = next.generatedColumn;
      buf1.originalLine = next.originalLine;
      buf1.originalColumn = next.originalColumn;
      this.#droppedMappingForRange = true;
    } else {
      // Only the range-start segment carries the range marker; the next
      // committed segment is the implicit range close. Only mark the mapping
      // as range if it actually allowed us to drop other mappings.
      this.#commitSlot(buf0, this.#droppedMappingForRange);
      this.#commitSlot(buf1, false);
      copySlot(buf0, next);
      buf1.generatedLine = 0;
      this.#droppedMappingForRange = false;
    }
  }

  #flushBuffer() {
    const buf0 = this.#buf0;
    if (buf0 === null) return;
    const buf1 = this.#buf1!;
    const buf2 = this.#buf2!;

    if (buf2.generatedLine !== 0) {
      this.#bufferSlot(buf2);
      buf2.generatedLine = 0;
    }

    if (buf0.generatedLine !== 0) {
      this.#commitSlot(
        buf0,
        buf1.generatedLine !== 0 && this.#droppedMappingForRange,
      );
      buf0.generatedLine = 0;
    }
    if (buf1.generatedLine !== 0) {
      this.#commitSlot(buf1, false);
      buf1.generatedLine = 0;
    }
    this.#droppedMappingForRange = false;
  }

  _normalizeFilename(filename: string): string {
    if (filename !== this._lastFilename) {
      this._lastFilename = filename;
      this._lastNormalizedFilename = filename.replace(/\\/g, "/");
    }
    return this._lastNormalizedFilename!;
  }
}
