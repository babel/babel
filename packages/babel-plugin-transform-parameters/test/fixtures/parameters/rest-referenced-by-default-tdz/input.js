function f(a = [b], ...b) {
  return b;
}

function g(a = b.length, ...b) {}

function h(a = (b = 1), ...b) {}
