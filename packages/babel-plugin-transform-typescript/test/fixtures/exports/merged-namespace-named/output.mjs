export let A;
(function (_A) {
  const value = _A.value = 1;
})(A || (A = {}));
export let B;
(function (_B) {
  const value = _B.value = 2;
})(B || (B = {}));
export { B as Alias };
