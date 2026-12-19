const proto: any = {
  x: 1,
  tag(...args: any[]) {
    return [this, ...args];
  },
};

const obj: any = {
  __proto__: proto,
  update() {
    const results = [super.x!++, ++(super.x as number)];
    return [...results, this.x];
  },
  assign() {
    (super.x as any) = 5;
    super.x! += 1;
    return this.x;
  },
  tagged() {
    return [super.tag!`a`, (super.tag as any)`b`];
  },
  delete() {
    delete super.x!;
  },
};

expect(obj.update()).toEqual([1, 2, 2]);
expect(obj.assign()).toBe(2);
const [t1, t2] = obj.tagged();
expect(t1[0]).toBe(obj);
expect(t1[1]).toEqual(["a"]);
expect(t2[0]).toBe(obj);
expect(t2[1]).toEqual(["b"]);
expect(() => obj.delete()).toThrow(ReferenceError);
expect(proto.x).toBe(1);
