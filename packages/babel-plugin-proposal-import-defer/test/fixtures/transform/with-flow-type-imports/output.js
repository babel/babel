"use strict";

function x(data) {
  x = () => data;
  return data = babelHelpers.interopRequireWildcard(require("x"));
}
later(() => {
  use(x().foo);
});
