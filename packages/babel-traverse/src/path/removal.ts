// This file contains methods responsible for removing a node.

import { hooks } from "./lib/removal-hooks.ts";
import { deleteCachedPath } from "../cache.ts";
import { _replaceWith } from "./replacement.ts";
import type NodePath from "./index.ts";
import { REMOVED, SHOULD_SKIP } from "./index.ts";
import * as t from "@babel/types";
import { updateSiblingKeys } from "./modification.ts";
import { resync } from "./context.ts";
import { walkUpTransparentExprWrappers } from "./lib/transparent-expr-wrappers.ts";

export function remove(this: NodePath<t.Node | null>) {
  _assertUnremoved.call(this);

  resync.call(this);

  const outer = walkUpTransparentExprWrappers(this);
  if (outer !== this) resync.call(outer);
  const handledByHook =
    outer.parentPath && hooks.some(fn => fn(outer, outer.parentPath));

  if (!handledByHook) {
    if (this.node && !this.opts?.noScope) {
      // Remove scope information relative to this node
      const bindings = t.getBindingIdentifiers(this.node, false, false, true);
      const scope =
        t.isVar(this.node) ||
        (t.isVariableDeclarator(this.node) && t.isVar(this.parent)) ||
        (t.isForXStatement(this.node) && t.isVar(this.node.left))
          ? (this.scope.getFunctionParent() ?? this.scope.getProgramParent())
          : this.scope;
      Object.keys(bindings).forEach(name => scope.removeBinding(name));
    }

    outer.shareCommentsWithSiblings();

    if (Array.isArray(outer.container)) {
      outer.container.splice(outer.key as number, 1);
      updateSiblingKeys.call(outer, outer.key as number, -1);
    } else {
      _replaceWith.call(outer, null);
    }

    for (let path = this.parentPath; path !== outer.parentPath;) {
      const { parentPath } = path;
      markRemoved(path);
      path = parentPath;
    }
  }

  markRemoved(this);
}

function markRemoved(path: NodePath<t.Node | null>) {
  path._traverseFlags |= SHOULD_SKIP | REMOVED;
  if (path.parent) {
    deleteCachedPath(path.parent, path.parentPath, path.node);
  }
  path.node = null;
}

export function _assertUnremoved(this: NodePath<t.Node | null>) {
  if (this.removed) {
    throw this.buildCodeFrameError(
      "NodePath has been removed so is read-only.",
    );
  }
}
