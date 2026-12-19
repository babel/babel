function f(input) {
  var errors, _t;
  return babelHelpers.regeneratorAsync(function (_context) {
    while (1) switch (_context.p = _context.n) {
      case 0:
        _context.p = 0;
        _context.n = 1;
        return babelHelpers.awaitAsyncGenerator(input);
      case 1:
        _context.n = 3;
        break;
      case 2:
        _context.p = 2;
        _t = _context.v;
        errors = _t.errors;
        return _context.a(2, errors);
      case 3:
        return _context.a(2);
    }
  }, null, null, [[0, 2]], Promise);
}
