function main(c, x) {
  let a = 1;
  x = do {
    {
      function f() {}
    }
    if (!c) return;
    a;
  };
  return typeof f;
}

expect(main(true)).toBe("function");
