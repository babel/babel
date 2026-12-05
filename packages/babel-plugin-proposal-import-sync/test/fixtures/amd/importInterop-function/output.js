define(["require"], function (_require) {
  "use strict";

  _require("./no-interop.js");
  _require(`./no-interop.js`);
  babelHelpers.interopRequireWildcard(_require("./node.js"), true);
  babelHelpers.interopRequireWildcard(_require("./babel.js"));
  babelHelpers.interopRequireWildcard(_require(`${getSpecifier()}`));
});
