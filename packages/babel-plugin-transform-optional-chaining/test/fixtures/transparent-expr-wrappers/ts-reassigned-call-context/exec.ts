function fn(this: any) {
  return this.id;
}

let a: any = {
  id: 1,
  get m() {
    (a as any) = { id: 2 };
    return fn;
  },
};
expect(a.m?.()).toBe(1);
expect(a.id).toBe(2);

let b: any = {
  id: 1,
  get m() {
    b!++;
    return fn;
  },
};
expect(b.m?.()).toBe(1);
expect(b).toBeNaN();

let c: any = {
  id: 1,
  get m() {
    for ((c as any) of [{ id: 2 }]);
    return fn;
  },
};
expect(c.m?.()).toBe(1);
expect(c.id).toBe(2);
