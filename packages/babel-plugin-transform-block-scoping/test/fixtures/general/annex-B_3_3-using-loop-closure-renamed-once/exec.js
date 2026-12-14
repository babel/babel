function test() {
  let a, result;
  {
    using r = null;
    {
      class f {}
      for (let i = 0; i < 1; i++) {
        {
          function f() {
            return 1;
          }
          result = f();
        }
      }
    }
  }
  return result;
}

expect(test()).toBe(1);
