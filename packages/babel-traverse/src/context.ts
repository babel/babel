import type { ExplodedVisitor, TraverseOptions } from "./types.ts";
import type NodePath from "./path/index.ts";
import type * as t from "@babel/types";

export default class TraversalContext<S = unknown> {
  constructor(opts: TraverseOptions & ExplodedVisitor<S>, state: S) {
    this.state = state;
    this.opts = opts;
  }

  declare state: S;
  declare opts: TraverseOptions & ExplodedVisitor<S>;
  queue: NodePath<t.Node | null>[] | null = null;
  // `undefined` until the context visits a queue, then `null` until a path
  // is queued with priority: the array is allocated lazily, see `_visitPaths`
  _priorityQueue: NodePath<t.Node | null>[] | null | undefined = undefined;

  // `null` until the context visits a queue, then an array
  get priorityQueue(): NodePath<t.Node | null>[] | null {
    const queue = this._priorityQueue;
    if (queue === undefined) return null;
    return queue ?? (this._priorityQueue = []);
  }
  set priorityQueue(queue: NodePath<t.Node | null>[] | null) {
    this._priorityQueue = queue;
  }

  maybeQueue(path: NodePath<t.Node | null>, notPriority?: boolean) {
    if (this.queue) {
      if (notPriority) {
        this.queue.push(path);
      } else {
        (this._priorityQueue ??= []).push(path);
      }
    }
  }
}
