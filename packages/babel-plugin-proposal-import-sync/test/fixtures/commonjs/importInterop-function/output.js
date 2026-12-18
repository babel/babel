"use strict";

require("./no-interop.js");
require(`./no-interop.js`);
babelHelpers.interopRequireWildcard(require("./node.js"), true);
babelHelpers.interopRequireWildcard(require("./babel.js"));
babelHelpers.interopRequireWildcard(require(`${getSpecifier()}`));
