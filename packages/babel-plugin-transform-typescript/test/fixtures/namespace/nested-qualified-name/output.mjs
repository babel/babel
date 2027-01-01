let A;
(function (_A) {
  let B;
  (function (_B) {
    let C;
    (function (_C) {
      const x = _C.x = 1;
    })(C || (C = _B.C || (_B.C = {})));
  })(B || (B = _A.B || (_A.B = {})));
  let D;
  (function (_D) {
    let E;
    (function (_E) {
      const y = _E.y = 2;
    })(E || (E = _D.E || (_D.E = {})));
  })(D || (D = {}));
})(A || (A = {}));
