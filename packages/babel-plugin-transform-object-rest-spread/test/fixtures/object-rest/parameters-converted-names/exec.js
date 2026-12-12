// When a parameter is moved whole into the body, every name it binds stays
// in scope of the closures of the other parameters.
const b = "outer";
function* f(a = () => b, [b, { ...c }]) {
  yield [a(), b, c];
}
expect(f(undefined, [1, { x: 2 }]).next().value).toEqual([1, 1, { x: 2 }]);

function* g([a, { ...b }], c = () => a) {
  yield [c(), a, b];
}
expect(g([3, { x: 4 }]).next().value).toEqual([3, 3, { x: 4 }]);

function h(a = () => b, [b, { ...c }]) {
  var c;
  return [a(), b, c];
}
expect(h(undefined, [5, { x: 6 }])).toEqual([5, 5, { x: 6 }]);

function* i(a = b, [b, { ...c }]) {}
expect(() => i(undefined, [7, {}])).toThrow(ReferenceError);
