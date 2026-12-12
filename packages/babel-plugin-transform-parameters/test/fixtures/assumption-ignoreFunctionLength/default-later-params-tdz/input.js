function f(a = b, b) {
  return a;
}

function g(a = b, b = 1) {
  return a;
}

// Read by a closure, which may run before it is initialized
function h(a = () => b, b = 1) {
  return a();
}
