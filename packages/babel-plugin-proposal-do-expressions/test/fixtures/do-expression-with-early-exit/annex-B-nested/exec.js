function main(c, x, y) {
  let a = 1;
  x = do {
    y = do {
      function f() {}
      if (!c) return;
      a;
    };
    2;
  };
  let f;
  return typeof f;
}

expect(main(true)).toBe("undefined");
