const _excluded = ["a"],
  _excluded2 = ["a"],
  _excluded3 = ["a"];
// A decorator is evaluated with its class: `b` is read in its TDZ
function f(_ref, _c = void 0, _ref2) {
  let {
      a = class {
        @d(b)
        m() {}
      }
    } = _ref,
    r = babelHelpers.objectWithoutProperties(_ref, _excluded);
  let c = _c === void 0 ? d() : _c;
  let b = _ref2;
}

// So is the decorator of a parameter
function g(_ref3, _c2 = void 0, _ref4) {
  let {
      a = class {
        m(@d(b)
        x) {}
      }
    } = _ref3,
    r = babelHelpers.objectWithoutProperties(_ref3, _excluded2);
  let c = _c2 === void 0 ? d() : _c2;
  let b = _ref4;
}

// A method may run before `b` is initialized
function h(_ref5, _c3 = void 0, _ref6) {
  let {
      a = class {
        m() {
          return b;
        }
      }
    } = _ref5,
    r = babelHelpers.objectWithoutProperties(_ref5, _excluded3);
  let c = _c3 === void 0 ? d() : _c3;
  let b = _ref6;
}
