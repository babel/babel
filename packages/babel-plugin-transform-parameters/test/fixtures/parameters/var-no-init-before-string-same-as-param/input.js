function f(x = 1, y) {
  var x;
  "use strict";
  function y() {}
  return (function () {
    return typeof this;
  })();
}

function g(x = 1, y) {
  label: var x;
  "use strict";
  function y() {}
  return (function () {
    return typeof this;
  })();
}

function h(x = 1, ...[y]) {
  var x;
  "foo";
  var y = 2;
  return [x, y];
}

function i(x = 1) {
  var x;
  "foo";
  {
    var x;
    "bar";
  }
  return x;
}
