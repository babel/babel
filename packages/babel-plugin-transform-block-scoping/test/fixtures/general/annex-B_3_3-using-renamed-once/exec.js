function test() {
  let a;
  {
    using r = null;
    let g = 1;
    {
      const g = 2;
      {
        function g() {
          return 1;
        }
        return g();
      }
    }
  }
}

expect(test()).toBe(1);
