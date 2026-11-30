let c = 5;
switch (c = 1) {
  case 1:
    const c = "inner";
    function h() { return c; }
}
expect(c).toBe(1);

let d = 5;
const arr = [1];
switch ([d] = arr) {
  default:
    const d = "inner";
    function g() { return d; }
}
expect(d).toBe(1);