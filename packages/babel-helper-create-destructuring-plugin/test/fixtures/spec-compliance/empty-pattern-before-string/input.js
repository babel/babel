function f(a = 1) {
  var {} = {};
  "use strict";
  return this;
}

function g() {
  ({} = {});
  "use strict";
  return this;
}

function h() {
  var {} = {};
  var {} = {};
  "use strict";
  return this;
}
