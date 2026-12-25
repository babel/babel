export { A, E };
let A;
(function (_A) {
  let B;
  (function (_B) {
    const value = _B.value = 1;
  })(B || (B = _A.B || (_A.B = {})));
})(A || (A = {}));
var E = /*#__PURE__*/function (E) {
  E[E["Member"] = 0] = "Member";
  return E;
}(E || {});
