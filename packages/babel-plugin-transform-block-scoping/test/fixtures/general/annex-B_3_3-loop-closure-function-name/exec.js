function test() {
  var seen;
  for (let i of [1]) {
    function f() {}
    seen = f.name;
  }
  let f;
  return seen;
}

expect(test()).toBe("f");
