var count = 0;
function key() {
  return {
    toString() {
      count++;
      return "p";
    },
  };
}

// Not the builtin Symbol, nor the classPrivateFieldLooseKey helper
function test() {
  function Symbol() {
    return key();
  }
  function classPrivateFieldLooseKey() {
    return key();
  }
  var symbolKey = Symbol("p");
  var helperKey = classPrivateFieldLooseKey("p");
  var o = { p: 1 };
  o[symbolKey] **= 2;
  expect(count).toBe(1);
  o[helperKey] **= 2;
  expect(count).toBe(2);
  expect(o.p).toBe(1);
}
test();
