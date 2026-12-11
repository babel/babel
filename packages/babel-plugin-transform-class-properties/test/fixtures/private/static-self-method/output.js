var _Foo;
var f = _Foo = class Foo {};
function _bar() {
  "use strict";

  return _Foo;
}
function _method() {
  "use strict";

  return function inner() {
    return _Foo;
  };
}
function _method_shadowed() {
  "use strict";

  new _Foo();
  return function inner() {
    var Foo = 3;
    return Foo;
  };
}
