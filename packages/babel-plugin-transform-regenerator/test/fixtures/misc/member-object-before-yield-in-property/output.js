var _marked = /*#__PURE__*/babelHelpers.regenerator().m(gen);
function gen(obj, target, other) {
  var _t, _t2, _t3, _t4, _t5, _t6, _t7, _t8, _t9, _t0, _t1, _t10;
  return babelHelpers.regenerator().w(function (_context) {
    while (1) switch (_context.n) {
      case 0:
        _t = babelHelpers.regeneratorKeys(obj);
      case 1:
        if ((_t2 = _t()).done) {
          _context.n = 3;
          break;
        }
        _t3 = target;
        _context.n = 2;
        return target = other, "key";
      case 2:
        _t4 = _context.v;
        _t3[_t4] = _t2.value;
        ;
        _context.n = 1;
        break;
      case 3:
        _t5 = target;
        _context.n = 4;
        return target = obj, "set";
      case 4:
        _t6 = _context.v;
        _t5[_t6] = 1;
        _t7 = target;
        _context.n = 5;
        return target = other, "get";
      case 5:
        _t8 = _context.v;
        _t9 = _t7[_t8];
        _context.n = 6;
        return "object";
      case 6:
        _t0 = _context.v;
        _context.n = 7;
        return "key";
      case 7:
        _t1 = _context.v;
        _t10 = _t0[_t1];
        return _context.a(2, [_t9, _t10]);
    }
  }, _marked);
}
