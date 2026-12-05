define(["require"], function (_require) {
  "use strict";

  ({
    with: {
      type: "json"
    }
  }), babelHelpers.interopRequireWildcard(_require("./foo.json"));
  (specifier => babelHelpers.interopRequireWildcard(_require(`${specifier}`)))(getSpecifier(), getOptions());
});
