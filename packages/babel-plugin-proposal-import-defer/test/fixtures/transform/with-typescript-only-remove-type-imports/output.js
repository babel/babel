"use strict";

var y = babelHelpers.interopRequireWildcard(require("y"));
var x = babelHelpers.interopRequireWildcard(require("x"));
later(() => {
  use(x.foo, y);
});
