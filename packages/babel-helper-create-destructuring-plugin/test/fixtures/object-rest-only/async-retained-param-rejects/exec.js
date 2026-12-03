// The errors of the parameters staying in the list reject the promise, also
// when the body is moved into an async function.
var w = "outer";
async function f({ a }, { ...v }, b = w) {
  var w = 1;
  return [a, v, b];
}

function thrower() {
  throw new RangeError("default");
}
async function g(a = thrower(), { ...v }, b = w) {
  var w = 1;
  return [a, v, b];
}

// A later parameter is still in its TDZ for the parameters moved with the body
const h = async ({ y = u } = {}, { a = y, ...r }, u) => {
  var y;
  return y;
};

return (async () => {
  let p;
  expect(() => {
    p = f(null, {});
  }).not.toThrow();
  await expect(p).rejects.toThrow(TypeError);
  expect(await f({ a: 1 }, { q: 2 })).toEqual([1, { q: 2 }, "outer"]);

  expect(() => {
    p = g(undefined, {});
  }).not.toThrow();
  await expect(p).rejects.toThrow(RangeError);
  expect(await g(1, { q: 2 })).toEqual([1, { q: 2 }, "outer"]);

  expect(() => {
    p = h(undefined, {}, 1);
  }).not.toThrow();
  await expect(p).rejects.toThrow(ReferenceError);
  expect(await h({ y: 2 }, {}, 1)).toBe(2);
})();
