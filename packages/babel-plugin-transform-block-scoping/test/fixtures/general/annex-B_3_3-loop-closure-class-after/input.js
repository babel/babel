function test() {
  for (let i = 0; i < 1; i++) {
    () => i;
    function N() {}
  }
  class N {}
  return N;
}
