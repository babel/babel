"use strict";

var x2 = babelHelpers.interopRequireWildcard(require("x"));
var x1 = x2;
later(() => {
  use(x1.foo, x2);
});
