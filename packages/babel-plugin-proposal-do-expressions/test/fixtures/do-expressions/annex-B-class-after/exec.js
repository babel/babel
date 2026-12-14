function test() {
  let a;
  var x = do {
    function f() {}
    f.name;
  };
  class f {}
  return x;
}

expect(test()).toBe("f");
