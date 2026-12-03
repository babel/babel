// The default value of `b` moves into the body, but `b` stays in the list:
// `a` stays there too, where `b` is in its TDZ.
function g() {
  return 1;
}
function f(a = b, { ...r }, b = g()) {
  return [a, b, r];
}
expect(() => f(undefined, {}, 2)).toThrow(ReferenceError);
expect(f(0, { q: 1 })).toEqual([0, 1, { q: 1 }]);

function assigned(a = (b = 5), { ...r }, b = g()) {
  return [a, b];
}
expect(() => assigned(undefined, {})).toThrow(ReferenceError);

// A closure reads it after it is initialized
function closure(a = () => b, { ...r }, b = g()) {
  return [a(), b];
}
expect(closure(undefined, {})).toEqual([1, 1]);
