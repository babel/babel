function test() {
  let a;
  switch (0) {
    case 0:
      function f() {
        return 1;
      }
      {
        function f() {
          return 2;
        }
      }
      return f();
  }
}

expect(test()).toBe(1);
