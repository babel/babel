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

// Read by a closure, which may run before it is initialized
function h(a, _temp2) {
  if (a === void 0) {
    a = () => b;
  }
  let b = _temp2 === void 0 ? 1 : _temp2;
  return a();
}
