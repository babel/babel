function f(x = 1) {
  with ({}) var x;
  return x;
}

function g(...[x]) {
  with ({}) label: var x;
  return x;
}

function h(x = 1, ...[y]) {
  with ({}) var x;
  var y = 2;
  return [x, y];
}

expect(f()).toBe(1);
expect(g(4)).toBe(4);
expect(h(5, 6)).toEqual([5, 2]);
