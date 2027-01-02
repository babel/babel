import * as lib from "lib";
let OnlyAliases;
(function (_OnlyAliases) {
  var a = lib.a;
  _OnlyAliases.a = a;
  var c = lib.b.c;
  _OnlyAliases.c = c;
})(OnlyAliases || (OnlyAliases = {}));
let Mixed;
(function (_Mixed) {
  const x = _Mixed.x = 1;
  var a = lib.a;
  _Mixed.a = a;
  var b = lib.b;
  var c = b.c;
  _Mixed.c = c;
  const y = _Mixed.y = a + c;
})(Mixed || (Mixed = {}));
let Nested;
(function (_Nested) {
  let Inner;
  (function (_Inner) {
    var a = lib.a;
    _Inner.a = a;
  })(Inner || (Inner = _Nested.Inner || (_Nested.Inner = {})));
})(Nested || (Nested = {}));
class Merged {}
(function (_Merged) {
  var a = lib.a;
  _Merged.a = a;
})(Merged || (Merged = {}));
let Self;
(function (_Self) {
  let A;
  (function (_A) {
    const v = _A.v = 1;
    var a = A.v;
    _A.a = a;
  })(A || (A = _Self.A || (_Self.A = {})));
  let B;
  (function (_B) {
    var b = Self.A.v;
    _B.b = b;
  })(B || (B = _Self.B || (_Self.B = {})));
})(Self || (Self = {}));
