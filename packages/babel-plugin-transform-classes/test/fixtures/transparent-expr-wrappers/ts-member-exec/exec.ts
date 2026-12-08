class A {
  tag(...args: any[]) {
    return [this, ...args];
  }
}
(A.prototype as any).x = 1;

class B extends A {
  update() {
    const results = [super.x!++, ++(super.x as number)];
    return [...results, this.x];
  }
  assign() {
    (super.x as any) = 5;
    super.x! += 1;
    return this.x;
  }
  tagged() {
    return [super.tag!`a`, (super.tag as any)`b`];
  }
  delete() {
    delete super.x!;
  }
}

const b = new B();
expect(b.update()).toEqual([1, 2, 2]);
expect(b.assign()).toBe(2);
const [t1, t2] = b.tagged();
expect(t1[0]).toBe(b);
expect(t1[1]).toEqual(["a"]);
expect(t2[0]).toBe(b);
expect(t2[1]).toEqual(["b"]);
expect(() => b.delete()).toThrow(ReferenceError);
expect((A.prototype as any).x).toBe(1);
