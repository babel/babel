var _marked = /*#__PURE__*/babelHelpers.regenerator().m(beforeYield),
  _marked2 = /*#__PURE__*/babelHelpers.regenerator().m(betweenYields),
  _marked3 = /*#__PURE__*/babelHelpers.regenerator().m(onlyYields),
  _marked4 = /*#__PURE__*/babelHelpers.regenerator().m(noSubstitutionBeforeYield),
  _marked5 = /*#__PURE__*/babelHelpers.regenerator().m(statement),
  _marked6 = /*#__PURE__*/babelHelpers.regenerator().m(nonLeapingTemplateNextToYield);
function beforeYield() {
  var _t;
  return babelHelpers.regenerator().w(function (_context) {
    while (1) switch (_context.n) {
      case 0:
        _t = `a${x}b${y}c`;
        _context.n = 1;
        return 1;
      case 1:
        return _context.a(2, `${_t}${_context.v}d${z}e`);
    }
  }, _marked);
}
function betweenYields() {
  var _t2, _t3;
  return babelHelpers.regenerator().w(function (_context2) {
    while (1) switch (_context2.n) {
      case 0:
        _t2 = `a${x}b`;
        _context2.n = 1;
        return 1;
      case 1:
        _t3 = `${_t2}${_context2.v}c${y}d`;
        _context2.n = 2;
        return 2;
      case 2:
        return _context2.a(2, `${_t3}${_context2.v}e${z}f`);
    }
  }, _marked2);
}
function onlyYields() {
  var _t4;
  return babelHelpers.regenerator().w(function (_context3) {
    while (1) switch (_context3.n) {
      case 0:
        _context3.n = 1;
        return 1;
      case 1:
        _t4 = `${_context3.v}`;
        _context3.n = 2;
        return 2;
      case 2:
        return _context3.a(2, `${_t4}${_context3.v}`);
    }
  }, _marked3);
}
function noSubstitutionBeforeYield() {
  return babelHelpers.regenerator().w(function (_context4) {
    while (1) switch (_context4.n) {
      case 0:
        _context4.n = 1;
        return 1;
      case 1:
        return _context4.a(2, `a${_context4.v}b${x}c`);
    }
  }, _marked4);
}
function statement() {
  var _t5;
  return babelHelpers.regenerator().w(function (_context5) {
    while (1) switch (_context5.n) {
      case 0:
        _t5 = `${x}`;
        _context5.n = 1;
        return 1;
      case 1:
        `${_t5}${_context5.v}`;
      case 2:
        return _context5.a(2);
    }
  }, _marked5);
}
function nonLeapingTemplateNextToYield() {
  var _t6, _t7;
  return babelHelpers.regenerator().w(function (_context6) {
    while (1) switch (_context6.n) {
      case 0:
        _t6 = `${x}`;
        x = 1;
        _context6.n = 1;
        return 2;
      case 1:
        _t7 = _context6.v;
        return _context6.a(2, [_t6, _t7]);
    }
  }, _marked6);
}
