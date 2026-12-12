function* gen(obj, target, other) {
  for (target[yield (target = other, "key")] in obj);
  target[yield (target = obj, "set")] = 1;
  return [target[yield (target = other, "get")], (yield "object")[yield "key"]];
}

const obj = { a: 1 };
const target = {};
const other = {};
const it = gen(obj, target, other);

expect(it.next()).toEqual({ value: "key", done: false });
expect(it.next("x")).toEqual({ value: "set", done: false });
expect(target).toEqual({ x: "a" });
expect(other).toEqual({});

expect(it.next("y")).toEqual({ value: "get", done: false });
expect(other).toEqual({ y: 1 });
expect(obj).toEqual({ a: 1 });

expect(it.next("a")).toEqual({ value: "object", done: false });
expect(it.next({ z: 2 })).toEqual({ value: "key", done: false });
expect(it.next("z")).toEqual({ value: [1, 2], done: true });
