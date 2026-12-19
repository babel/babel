function test() {
  let a;
  {
    using r = null;
    class F {
      static x() {}
    }
    {
      function F() {}
    }
    return typeof F.x;
  }
}

expect(test()).toBe("function");
