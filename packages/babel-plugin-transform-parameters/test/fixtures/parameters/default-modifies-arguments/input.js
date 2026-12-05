function f(a = (arguments[1] = 99), b = Number()) {
  return [a, b];
}

function g(a = (arguments[1] = 99), ...r) {
  return r;
}

function h(a = () => {}, b = 1) {
  return arguments[1];
}
