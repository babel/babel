// A direct `eval` in the arguments of a call or tag whose callee is an
// optional chain declares its variables in the scope of the parameters, not
// in the arrow function that declares the temporary variables of the chain.
const a = {
  x: {
    m() {
      return this;
    },
  },
};

function call(a, r = (a.x?.m)(eval("var leaked = 1"))) {
  return [r, typeof leaked];
}
expect(call(a)).toEqual([a.x, "number"]);

function tag(a, r = (a.x?.m)`${eval("var leaked = 1")}`) {
  return [r, typeof leaked];
}
expect(tag(a)).toEqual([a.x, "number"]);
