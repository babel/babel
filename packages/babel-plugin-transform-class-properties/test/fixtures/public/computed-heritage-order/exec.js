const log = [];
const logged = value => {
  log.push(value);
  return value;
};
class Base {}

class A extends (logged("heritage"), Base) {
  [logged("method")]() {}
  [logged("field")] = 1;
  static [logged("static")] = 2;
}
expect(log).toEqual(["heritage", "method", "field", "static"]);
expect(Object.getPrototypeOf(A)).toBe(Base);

// The keys are not evaluated when the heritage throws
log.length = 0;
expect(() => {
  class B extends (() => {
    throw new Error("heritage");
  })() {
    [logged("field")] = 1;
  }
}).toThrow("heritage");
expect(log).toEqual([]);

// The heritage is read before a key reassigns it
let Parent = Base;
class Other {}
class C extends Parent {
  [(Parent = Other, "field")] = 1;
}
expect(Object.getPrototypeOf(C)).toBe(Base);

// Globals that are not builtins and properties are read before the keys
log.length = 0;
expect(() => {
  class D extends UndeclaredHeritageGlobal {
    [logged("field")] = 1;
  }
}).toThrow(ReferenceError);
expect(log).toEqual([]);

globalThis.HeritageGlobal = Base;
class E extends HeritageGlobal {
  [(globalThis.HeritageGlobal = Other, "field")] = 1;
}
expect(Object.getPrototypeOf(E)).toBe(Base);
delete globalThis.HeritageGlobal;

const ns = { Parent: Base };
class F extends ns.Parent {
  [(ns.Parent = Other, "field")] = 1;
}
expect(Object.getPrototypeOf(F)).toBe(Base);

const getterNs = {
  get Parent() {
    log.push("heritage");
    return Base;
  },
};
class G extends getterNs.Parent {
  [logged("field")] = 1;
}
expect(log).toEqual(["heritage", "field"]);
