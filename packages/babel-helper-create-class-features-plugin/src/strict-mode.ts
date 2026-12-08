import { types as t } from "@babel/core";

// Class bodies are always strict: the code moved out of a class that is in
// sloppy code must be kept strict.

// hasUseStrict and addUseStrict are duplicated in
// packages/babel-plugin-transform-classes/src/strict-mode.ts: keep them in sync.

function hasUseStrict(fn: t.Function): boolean {
  return (
    t.isBlockStatement(fn.body) &&
    fn.body.directives.some(d => d.value.value === "use strict")
  );
}

/**
 * Adds a "use strict" directive to a function. Returns false when the
 * function has non-simple parameters, which do not allow the directive.
 */
export function addUseStrict(fn: t.Function): boolean {
  if (hasUseStrict(fn)) return true;
  if (!fn.params.every(param => t.isIdentifier(param))) return false;
  if (!t.isBlockStatement(fn.body)) {
    fn.body = t.blockStatement([t.returnStatement(fn.body)]);
  }
  fn.body.directives.push(t.directive(t.directiveLiteral("use strict")));
  return true;
}
