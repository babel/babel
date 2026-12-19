function main(c) {
  let a = 1;
  var x = do {
    function E() {}
    if (!c) return;
    a;
  };
  enum E { A }
  return typeof E;
}

expect(main(true)).toBe("object");
