import type * as t from "@babel/types";
import type { Token } from "@babel/parser";

import { VISITOR_KEYS } from "@babel/types";

function appendTokenRange(
  entry: number | number[] | undefined,
  from: number,
  to: number,
): number | number[] {
  if (entry === undefined && to - from === 1) return from;
  const indexes =
    entry === undefined ? [] : typeof entry === "number" ? [entry] : entry;
  for (let k = from; k < to; k++) indexes.push(k);
  return indexes;
}

export class TokenMap {
  _tokens: Token[];
  _source: string;

  // Store a single token index as a number (the common case for most AST
  // nodes), and an array only when a node owns 2+ tokens.
  _nodesToTokenIndexes = new Map<t.Node, number | number[]>();
  _nodesOccurrencesCountCache = new Map<
    t.Node,
    { test: string; count: number; i: number }
  >();

  constructor(ast: t.Node, tokens: Token[], source: string) {
    this._tokens = tokens;
    this._source = source;

    this._indexNode(ast);
  }

  getIndexes(node: t.Node): readonly number[] | undefined {
    const entry = this._nodesToTokenIndexes.get(node);
    if (entry === undefined) return undefined;
    return typeof entry === "number" ? [entry] : entry;
  }

  getLastToken(node: t.Node): Token | null {
    const entry = this._nodesToTokenIndexes.get(node);
    if (entry === undefined) return null;
    const index = typeof entry === "number" ? entry : entry[entry.length - 1];
    return this._tokens[index];
  }

  find(
    node: t.Node,
    condition: (token: Token, index: number) => boolean,
  ): Token | null {
    const entry = this._nodesToTokenIndexes.get(node);
    if (entry === undefined) return null;
    if (typeof entry === "number") {
      const tok = this._tokens[entry];
      return condition(tok, entry) ? tok : null;
    }
    const tokens = this._tokens;
    for (let k = 0; k < entry.length; k++) {
      const index = entry[k];
      const tok = tokens[index];
      if (condition(tok, index)) return tok;
    }
    return null;
  }

  findLastMatchingIndex(node: t.Node, test: string): number {
    const entry = this._nodesToTokenIndexes.get(node);
    if (entry === undefined) return -1;
    if (typeof entry === "number") {
      return this.matchesOriginal(this._tokens[entry], test) ? entry : -1;
    }
    const tokens = this._tokens;
    for (let k = entry.length - 1; k >= 0; k--) {
      const index = entry[k];
      if (this.matchesOriginal(tokens[index], test)) return index;
    }
    return -1;
  }

  findByValue(node: t.Node, value: string): Token | null {
    const entry = this._nodesToTokenIndexes.get(node);
    if (entry === undefined) return null;
    if (typeof entry === "number") {
      const tok = this._tokens[entry];
      return tok.value === value ? tok : null;
    }
    const tokens = this._tokens;
    for (let k = 0; k < entry.length; k++) {
      const tok = tokens[entry[k]];
      if (tok.value === value) return tok;
    }
    return null;
  }

  findMatching(
    node: t.Node,
    test: string | number,
    occurrenceCount: number = 0,
  ): Token | null {
    const entry = this._nodesToTokenIndexes.get(node);
    if (entry === undefined) return null;
    if (typeof test === "number") {
      test = String.fromCharCode(test);
    }
    if (typeof entry === "number") {
      if (occurrenceCount !== 0) return null;
      const tok = this._tokens[entry];
      return this.matchesOriginal(tok, test) ? tok : null;
    }

    let i = 0;
    const count = occurrenceCount;
    let cache: { test: string; count: number; i: number } | undefined;

    // To avoid O(n^2) search when printing lists (such as arrays), we
    // cache the last index of a given token for a given occurrence count.
    // If then we are asked to find the next occurrence of the same token,
    // we start from the index of the previously found token.
    // This cache only kicks in after 2 tokens of the same type, to avoid
    // overhead in the simple case of having unique tokens per node.
    if (count > 1) {
      cache = this._nodesOccurrencesCountCache.get(node);
      if (cache?.test === test && cache.count < count) {
        i = cache.i + 1;
        occurrenceCount -= cache.count + 1;
      }
    }

    const tokens = this._tokens;
    for (; i < entry.length; i++) {
      const tok = tokens[entry[i]];
      if (this.matchesOriginal(tok, test)) {
        if (occurrenceCount === 0) {
          if (count > 0) {
            if (cache) {
              cache.test = test;
              cache.count = count;
              cache.i = i;
            } else {
              this._nodesOccurrencesCountCache.set(node, { test, count, i });
            }
          }
          return tok;
        }
        occurrenceCount--;
      }
    }
    return null;
  }

  matchesOriginal(token: Token, test: string) {
    if (token.end - token.start !== test.length) return false;
    if (token.value != null) return token.value === test;
    return this._source.startsWith(test, token.start);
  }

  startMatches(node: t.Node, test: string): boolean {
    const entry = this._nodesToTokenIndexes.get(node);
    if (entry === undefined) return false;
    const tok = this._tokens[typeof entry === "number" ? entry : entry[0]];
    if (tok.start !== node.start) return false;
    return this.matchesOriginal(tok, test);
  }

  endMatches(node: t.Node, test: string): boolean {
    const tok = this.getLastToken(node);
    return (
      tok !== null && tok.end === node.end && this.matchesOriginal(tok, test)
    );
  }

  _indexNode(node: t.Node): void {
    if (node.start != null && node.end != null) {
      const high = this._tokens.length - 1;
      const first = this._findFirstTokenOfNode(node.start, 0, high);
      const last = this._findLastTokenOfNode(node.end, first, high);
      this._indexNodeWithBounds(node, first, last);
      return;
    }
    const keys = VISITOR_KEYS[node.type];
    if (!keys) return;
    for (let i = 0; i < keys.length; i++) {
      const child = (node as any)[keys[i]];
      if (child == null) continue;
      if (Array.isArray(child)) {
        for (let j = 0; j < child.length; j++) {
          const item = child[j];
          if (item != null) this._indexNode(item);
        }
      } else {
        this._indexNode(child);
      }
    }
  }

  _indexNodeWithBounds(node: t.Node, first: number, last: number): void {
    const type = node.type;
    // Plain identifiers don't need token alignment because Printer#print
    // already aligns them to node.loc.start.
    if (type === "Identifier" && !node.typeAnnotation && !node.decorators) {
      if (first > last) return;
      if (first === last) {
        if (
          !node.loc?.start ||
          node.end! - node.start! !== node.name.length ||
          node.innerComments?.length
        ) {
          this._nodesToTokenIndexes.set(node, first);
        }
        return;
      }
    }

    let curLow = first;
    let entry: number | number[] | undefined;

    if (type === "TemplateLiteral") {
      // We need special handling to iterate TemplateLiteral
      // children in order, since the two lists are interleaved.
      const { quasis, expressions } = node;
      for (let i = 0, len = quasis.length * 2 - 1; i < len; i++) {
        const item = i & 1 ? expressions[i >> 1] : quasis[i >> 1];
        const childFirst = this._indexChildStart(item, curLow, last);
        if (childFirst !== -1) {
          if (curLow < childFirst) {
            entry = appendTokenRange(entry, curLow, childFirst);
          }
          curLow = this._indexChildEnd(item, childFirst, last) + 1;
        }
      }
    } else {
      const keys = VISITOR_KEYS[type];
      if (keys) {
        for (let i = 0; i < keys.length; i++) {
          const key = keys[i];
          const child = (node as any)[key];
          if (child == null) continue;

          if (
            key === "declaration" &&
            (type === "ExportNamedDeclaration" ||
              type === "ExportDefaultDeclaration") &&
            child.type === "ClassDeclaration"
          ) {
            // `@dec export class Foo {}`: `export` falls inside ClassDeclaration,
            // so index the class without excluding it from the export's tokens.
            this._indexNode(child);
            continue;
          }

          const isArr = Array.isArray(child);
          const len = isArr ? child.length : 1;
          for (let j = 0; j < len; j++) {
            const item = isArr ? child[j] : child;
            if (item == null) continue;
            const childFirst = this._indexChildStart(item, curLow, last);
            if (childFirst !== -1) {
              if (curLow < childFirst) {
                entry = appendTokenRange(entry, curLow, childFirst);
              }
              curLow = this._indexChildEnd(item, childFirst, last) + 1;
            }
          }
        }
      }
    }

    if (curLow <= last) {
      entry = appendTokenRange(entry, curLow, last + 1);
    }
    if (entry !== undefined) {
      this._nodesToTokenIndexes.set(node, entry);
    }
  }

  _indexChildStart(child: t.Node, low: number, last: number): number {
    const childStart = child.start;
    if (childStart == null || child.end == null) {
      this._indexNode(child);
      return -1;
    }
    const tokens = this._tokens;
    if (low <= last && tokens[low].start === childStart) {
      return low;
    }
    if (low + 1 <= last && tokens[low + 1].start === childStart) {
      return low + 1;
    }
    return this._findFirstTokenOfNode(childStart, low, last);
  }

  _indexChildEnd(child: t.Node, childFirst: number, last: number): number {
    const childEnd = child.end!;
    const childLast =
      childFirst <= last && this._tokens[childFirst].end === childEnd
        ? childFirst
        : this._findLastTokenOfNode(childEnd, childFirst, last);
    this._indexNodeWithBounds(child, childFirst, childLast);
    return childLast;
  }

  _findFirstTokenOfNode(start: number, low: number, high: number): number {
    const tokens = this._tokens;
    while (low <= high) {
      const mid = (high + low) >> 1;
      const midStart = tokens[mid].start;
      if (start < midStart) {
        high = mid - 1;
      } else if (start > midStart) {
        low = mid + 1;
      } else {
        return mid;
      }
    }
    return low;
  }

  _findLastTokenOfNode(end: number, low: number, high: number): number {
    const tokens = this._tokens;
    while (low <= high) {
      const mid = (high + low) >> 1;
      const midEnd = tokens[mid].end;
      if (end < midEnd) {
        high = mid - 1;
      } else if (end > midEnd) {
        low = mid + 1;
      } else {
        return mid;
      }
    }
    return high;
  }
}
