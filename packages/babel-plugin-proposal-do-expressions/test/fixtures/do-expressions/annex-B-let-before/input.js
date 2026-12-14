function test() {
  let f;
  return do {
    function f() {}
    f.name;
  };
}
