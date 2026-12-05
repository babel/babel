function f(a = b, b) {
  return a;
}

function g(a = b, b = 1) {
  return a;
}

// Read by a closure, after it is initialized
function h(a = () => b, b = 1) {
  return a();
}
