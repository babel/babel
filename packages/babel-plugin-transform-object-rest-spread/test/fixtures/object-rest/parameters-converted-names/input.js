function* f(a = () => b, [b, { ...c }]) {}
function* g([a, { ...b }], c = () => a) {}
function h(a = () => b, [b, { ...c }]) {
  var c;
}
