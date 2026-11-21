"use strict";

async function f() {
  return (specifier => babelHelpers.interopRequireWildcard(require(`${specifier}`)))(await getSpecifier());
}
function* g() {
  return (specifier => babelHelpers.interopRequireWildcard(require(`${specifier}`)))(yield);
}
function* h() {
  return (specifier => babelHelpers.interopRequireWildcard(require(`${specifier}`)))({
    [yield]() {}
  });
}
