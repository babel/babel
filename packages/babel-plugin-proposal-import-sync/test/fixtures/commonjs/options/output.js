"use strict";

({
  with: {
    type: "json"
  }
}), babelHelpers.interopRequireWildcard(require("./foo.json"));
(specifier => babelHelpers.interopRequireWildcard(require(`${specifier}`)))(getSpecifier(), getOptions());
