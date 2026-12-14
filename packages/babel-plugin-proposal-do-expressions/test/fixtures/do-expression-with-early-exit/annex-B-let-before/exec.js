function main(c, x) {
  let f;
  x = do {
    {
      function f() {}
    }
    if (!c) return;
    1;
  };
  return typeof f;
}

expect(main(true)).toBe("undefined");
