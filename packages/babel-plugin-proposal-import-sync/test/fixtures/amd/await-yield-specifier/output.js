define(["require"], function (_require) {
  "use strict";

  async function f() {
    return (specifier => babelHelpers.interopRequireWildcard(_require(`${specifier}`)))(await getSpecifier());
  }
  function* g() {
    return (specifier => babelHelpers.interopRequireWildcard(_require(`${specifier}`)))(yield);
  }
  function* h() {
    return (specifier => babelHelpers.interopRequireWildcard(_require(`${specifier}`)))({
      [yield]() {}
    });
  }
});
