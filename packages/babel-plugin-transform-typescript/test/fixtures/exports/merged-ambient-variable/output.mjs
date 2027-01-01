export { A as X, B as Y, C as Z };
export let A;
export let B;
(function (_B) {
  const value = _B.value = 1;
})(B || (B = {}));
var C = 2;
