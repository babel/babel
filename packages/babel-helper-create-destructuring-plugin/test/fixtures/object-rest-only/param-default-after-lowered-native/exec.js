// A default value following a lowered parameter is evaluated after it,
// without reading `arguments`: arrow functions stay arrow functions.
const log = [];
function d(name) {
  log.push(name);
  return "default " + name;
}

class Base {
  constructor(v) {
    this.base = v;
  }
}
class SuperCall extends Base {
  constructor() {
    const f = ({ ...r }, b = d("super")) => {
      super(b);
      return [r, this.base];
    };
    f({ q: 1 });
  }
}
expect(new SuperCall().base).toBe("default super");

class ThisBeforeSuper extends Base {
  constructor() {
    const f = ({ ...r }, b = this) => b;
    expect(() => f({})).toThrow(ReferenceError);
    super();
  }
}
new ThisBeforeSuper();

class Fields {
  static sf = ({ ...y }, b = d("sf")) => [y, b];
  f = ({ ...y }, b = d("f")) => [y, b];
}
expect(Fields.sf.name).toBe("sf");
expect(new Fields().f.name).toBe("f");

function outer() {
  return ({ ...a }, b = arguments[1]) => {
    var arguments = 5;
    return [a, b, arguments];
  };
}
expect(outer("oa0", "oa1")({ q: 1 })).toEqual([{ q: 1 }, "oa1", 5]);

function bodyFunction({ ...y }, b = d("bodyFunction")) {
  function arguments() {}
  return [y, b, typeof arguments];
}
expect(bodyFunction({ q: 1 }, "b0")).toEqual([{ q: 1 }, "b0", "function"]);

function param({ ...y }, arguments, b = d("param")) {
  return [y, b, arguments];
}
expect(param({ q: 1 }, "a1", "b0")).toEqual([{ q: 1 }, "b0", "a1"]);

const setter = Object.getOwnPropertyDescriptor(
  { set s([{ ...z }, c = d("setter")] = []) {} },
  "s",
).set;
expect(setter.length).toBe(0);

function order({ ...r }, b = d("b"), c, e = d("e")) {
  return [r, b, c, e];
}
expect(order.length).toBe(1);
expect(
  order({
    get q() {
      log.push("q");
      return 1;
    },
  }),
).toEqual([{ q: 1 }, "default b", undefined, "default e"]);
expect(order({}, undefined, 1, 2)).toEqual([{}, "default b", 1, 2]);

expect(log).toEqual(["super", "q", "b", "e", "b"]);
