// The methods of the first object keep their native `super`: the object is
// the target of the spread
const p = { m(...args) { return args; } };
const o = {
  __proto__: p,
  destructure() {
    ({ v: super.x } = { v: 4 });
    [super.y = 7] = [];
    for (super.z of [3, 4]);
    return [this.x, this.y, this.z];
  },
  call() {
    return super.m(...new Set([2, 3]));
  },
  set() {
    "use strict";
    super.w = 3;
  },
  ...{},
};
expect(o.destructure()).toEqual([4, 7, 4]);
expect(o.call()).toEqual([2, 3]);
expect(() => o.set.call(null)).toThrow(TypeError);

// After a spread, a method destructuring to `super` keeps its native `super`
// too, which helper-replace-supers can't replace
const q = {
  __proto__: p,
  ...{},
  destructure() {
    ({ v: super.x } = { v: 4 });
    [...super.y] = [7];
    for (super.z in { k: 1 });
    return [this.x, this.y, this.z];
  },
};
expect(q.destructure()).toEqual([4, [7], "k"]);
