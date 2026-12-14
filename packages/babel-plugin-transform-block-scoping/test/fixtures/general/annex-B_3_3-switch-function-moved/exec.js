function test() {
  let result;
  switch (0) {
    case 0:
      function f(n) {
        return n ? f(n - 1) : 1;
      }
      result = f(1);
  }
  class f {}
  return result;
}

expect(test()).toBe(1);
