let Mixed;
(function (_Mixed) {
  const x = _Mixed.x = 1;
})(Mixed || (Mixed = {}));
let Shadowed;
(function (_Shadowed) {
  let Types;
  (function (_Types2) {
    const a = _Types2.a = 1;
  })(Types || (Types = {}));
  var a = Types.a;
  _Shadowed.a = a;
})(Shadowed || (Shadowed = {}));
export {};
