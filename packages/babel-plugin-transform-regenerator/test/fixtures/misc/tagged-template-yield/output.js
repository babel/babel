var _marked = /*#__PURE__*/babelHelpers.regenerator().m(plainTag),
  _marked2 = /*#__PURE__*/babelHelpers.regenerator().m(memberTag),
  _marked3 = /*#__PURE__*/babelHelpers.regenerator().m(computedMemberTag),
  _marked4 = /*#__PURE__*/babelHelpers.regenerator().m(leapingMemberTagObject),
  _marked5 = /*#__PURE__*/babelHelpers.regenerator().m(leapingTag),
  _marked6 = /*#__PURE__*/babelHelpers.regenerator().m(memberTagStatement);
function plainTag() {
  var _t, _t2;
  return babelHelpers.regenerator().w(function (_context) {
    while (1) switch (_context.n) {
      case 0:
        _t = tag;
        _t2 = x;
        _context.n = 1;
        return 1;
      case 1:
        return _context.a(2, _t`a${_t2}b${_context.v}c${y}d`);
    }
  }, _marked);
}
function memberTag() {
  var _t3, _t4, _t5;
  return babelHelpers.regenerator().w(function (_context2) {
    while (1) switch (_context2.n) {
      case 0:
        _t3 = obj;
        _t4 = _t3.m;
        _t5 = x;
        _context2.n = 1;
        return 1;
      case 1:
        return _context2.a(2, function (_arg0, _arg1, _arg2, _arg3) {
          return _t4.call(_t3, _arg0, _arg1, _arg2, _arg3);
        }`a${_t5}b${_context2.v}c${y}d`);
    }
  }, _marked2);
}
function computedMemberTag() {
  var _t6, _t7, _t8;
  return babelHelpers.regenerator().w(function (_context3) {
    while (1) switch (_context3.n) {
      case 0:
        _t6 = obj;
        _t7 = key;
        _t8 = _t6[_t7];
        _context3.n = 1;
        return 1;
      case 1:
        return _context3.a(2, function (_arg0, _arg1) {
          return _t8.call(_t6, _arg0, _arg1);
        }`a${_context3.v}b`);
    }
  }, _marked3);
}
function leapingMemberTagObject() {
  return babelHelpers.regenerator().w(function (_context4) {
    while (1) switch (_context4.n) {
      case 0:
        _context4.n = 1;
        return 1;
      case 1:
        return _context4.a(2, _context4.v.m`a${x}b`);
    }
  }, _marked4);
}
function leapingTag() {
  var _t9;
  return babelHelpers.regenerator().w(function (_context5) {
    while (1) switch (_context5.n) {
      case 0:
        _context5.n = 1;
        return 1;
      case 1:
        _t9 = _context5.v;
        return _context5.a(2, _t9`a${x}b`);
    }
  }, _marked5);
}
function memberTagStatement() {
  var _t0, _t1;
  return babelHelpers.regenerator().w(function (_context6) {
    while (1) switch (_context6.n) {
      case 0:
        _t0 = obj;
        _t1 = _t0.m;
        _context6.n = 1;
        return 1;
      case 1:
        (function (_arg0, _arg1) {
          return _t1.call(_t0, _arg0, _arg1);
        })`a${_context6.v}b`;
      case 2:
        return _context6.a(2);
    }
  }, _marked6);
}
