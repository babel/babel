var x = 1;
x = 3;
var y;
y = 2;
export let E = /*#__PURE__*/function (E) {
  E[E["A"] = x] = "A";
  E[E["B"] = y] = "B";
  return E;
}({});
