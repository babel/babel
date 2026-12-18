// A parameter read by a lowered pattern is declared after it in the body, to
// stay in its TDZ: the closures of the other parameters still see it.
function* earlier(y = () => b, { a = b, ...r }, b) {
  yield [y(), a, r];
}
expect(earlier(undefined, { a: 1 }, 3).next().value).toEqual([3, 1, {}]);
expect(() => earlier(undefined, {}, 3)).toThrow(ReferenceError);

function conflicting(y = () => b, { a = b, ...r }, b, c = r) {
  return [y(), c];
}
expect(conflicting(undefined, { a: 1, q: 2 }, 3)).toEqual([3, { q: 2 }]);
expect(conflicting.length).toBe(0);

function* later({ a = b, ...r }, b, c = () => b) {
  b = 4;
  yield c();
}
expect(later({ a: 1 }, 3).next().value).toBe(4);

// So does a parameter whose default value reads a lowered binding
function defaulted(y = () => b, { ...r }, b = r) {
  var q = 1;
  return [y(), q];
}
expect(defaulted(undefined, { p: 1 })).toEqual([{ p: 1 }, 1]);

// A parameter following the one reading the lowered binding stays in its TDZ
function afterConflict({ a = b, ...r }, c = r, b) {
  return a;
}
expect(() => afterConflict({}, undefined, 3)).toThrow(ReferenceError);
expect(afterConflict({ a: 1 }, undefined, 3)).toBe(1);

function readByDefault({ ...r }, c = r, d = b, b) {
  return d;
}
expect(() => readByDefault({}, undefined, undefined, 3)).toThrow(
  ReferenceError,
);
expect(readByDefault({}, undefined, 2, 3)).toBe(2);

function restAfterConflict({ a = b, ...r }, c = r, ...b) {
  return [a, b];
}
expect(() => restAfterConflict({}, undefined, 3)).toThrow(ReferenceError);
expect(restAfterConflict({ a: 1 }, undefined, 3)).toEqual([1, [3]]);
