var _marked = /*#__PURE__*/babelHelpers.regenerator().m(gen);
function gen(obj) {
  var x, y, _t, _t2;
  return babelHelpers.regenerator().w(function (_context) {
    while (1) switch (_context.n) {
      case 0:
        _t = babelHelpers.regeneratorKeys(obj);
      case 1:
        if ((_t2 = _t()).done) {
          _context.n = 3;
          break;
        }
        [x = {
          m() {
            return 1;
          }
        }] = _t2.value;
        _context.n = 2;
        return x.m();
      case 2:
        _context.n = 1;
        break;
      case 3:
        [y = class {
          static {
            this.s = 2;
          }
          m() {
            return 3;
          }
        }] = [];
        _context.n = 4;
        return y.s + new y().m();
      case 4:
        return _context.a(2);
    }
  }, _marked);
}
