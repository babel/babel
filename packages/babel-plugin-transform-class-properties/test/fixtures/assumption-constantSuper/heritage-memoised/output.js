var _String2, _mixin;
var bases = [/*#__PURE__*/function () {
  "use strict";

  function _class() {
    babelHelpers.classCallCheck(this, _class);
  }
  return babelHelpers.createClass(_class, [{
    key: "m",
    value: function m() {
      return "a";
    }
  }]);
}(), /*#__PURE__*/function () {
  "use strict";

  function _class2() {
    babelHelpers.classCallCheck(this, _class2);
  }
  return babelHelpers.createClass(_class2, [{
    key: "m",
    value: function m() {
      return "b";
    }
  }]);
}()];
var classes = [];

// The heritage memoised in the loop body is a new variable in each iteration
for (var i = 0; i < 2; i++) {
  var _String = void 0,
    _bases$i = void 0;
  _bases$i = bases[i];
  _String = String(i);
  var C = /*#__PURE__*/function (_bases$i2) {
    "use strict";

    function C(...args) {
      var _this;
      babelHelpers.classCallCheck(this, C);
      _this = babelHelpers.callSuper(this, C, [...args]);
      babelHelpers.defineProperty(_this, _String, 1);
      return _this;
    }
    babelHelpers.inherits(C, _bases$i2);
    return babelHelpers.createClass(C, [{
      key: "m",
      value: function m() {
        return _bases$i2.prototype.m.call(this);
      }
    }]);
  }(_bases$i);
  classes.push(C);
}

// The heritage memoised once is not copied again
var mixin = B => /*#__PURE__*/function (_B) {
  "use strict";

  function _class3() {
    babelHelpers.classCallCheck(this, _class3);
    return babelHelpers.callSuper(this, _class3, arguments);
  }
  babelHelpers.inherits(_class3, _B);
  return babelHelpers.createClass(_class3);
}(B);
_mixin = mixin(bases[0]);
_String2 = String(2);
var D = /*#__PURE__*/function (_mixin2) {
  "use strict";

  function D(...args) {
    var _this2;
    babelHelpers.classCallCheck(this, D);
    _this2 = babelHelpers.callSuper(this, D, [...args]);
    babelHelpers.defineProperty(_this2, _String2, 1);
    return _this2;
  }
  babelHelpers.inherits(D, _mixin2);
  return babelHelpers.createClass(D, [{
    key: "m",
    value: function m() {
      return _mixin2.prototype.m.call(this);
    }
  }]);
}(_mixin);
classes.push(D);

// A variable written by the user can be shadowed in the methods
var B;
B = bases[1];
var E = /*#__PURE__*/function (_B2) {
  "use strict";

  function E() {
    babelHelpers.classCallCheck(this, E);
    return babelHelpers.callSuper(this, E, arguments);
  }
  babelHelpers.inherits(E, _B2);
  return babelHelpers.createClass(E, [{
    key: "m",
    value: function m() {
      var B = null;
      return _B2.prototype.m.call(this);
    }
  }]);
}(B);
classes.push(E);
expect(classes.map(C => new C().m())).toEqual(["a", "b", "a", "b"]);
