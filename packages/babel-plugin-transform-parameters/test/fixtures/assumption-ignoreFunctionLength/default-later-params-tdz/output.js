function f(a, _ref) {
  if (a === void 0) {
    a = b;
  }
  let b = _ref;
  return a;
}
function g(a, _temp) {
  if (a === void 0) {
    a = b;
  }
  let b = _temp === void 0 ? 1 : _temp;
  return a;
}

// Read by a closure, after it is initialized
function h(a, b) {
  if (a === void 0) {
    a = () => b;
  }
  if (b === void 0) {
    b = 1;
  }
  return a();
}
