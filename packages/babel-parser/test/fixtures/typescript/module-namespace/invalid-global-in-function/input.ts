export { x };

function f(a) {
  global {
    let a;
    const x = 1;
  }
}
