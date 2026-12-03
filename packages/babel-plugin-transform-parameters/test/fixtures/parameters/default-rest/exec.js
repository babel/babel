const a = 1;
// The default value reads the rest parameter, not the outer `a`. It is in its
// TDZ, which transform-block-scoping does not keep (see
// rest-referenced-by-default-tdz).
function rest(b = a, ...a) {
  expect(b).toBeUndefined();
}
rest(undefined, 2)

function rest2(b = a, ...a) {
  expect(a[0]).toBe(2);
}
rest2(undefined, 2)

function rest3(b = a, ...a) {
  expect(a).toHaveLength(1);
}
rest3(undefined, 2)
