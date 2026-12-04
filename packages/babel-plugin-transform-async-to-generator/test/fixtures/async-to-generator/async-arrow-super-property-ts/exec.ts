class Base {
  isThis() {
    return this === obj;
  }
  tag() {
    return this === obj;
  }
}
(Base.prototype as any).x = 1;

class Derived extends Base {
  declare x: number;
  declare y: number;

  method() {
    return (async () => {
      const results = [super.isThis!(), (super.tag as any)`x`];
      (super.y as any) = 1;
      (super.x as any) += 1;
      results.push(super.x!++);
      return results;
    })();
  }
}

const obj = new Derived();

return obj.method().then(results => {
  expect(results).toEqual([true, true, 1]);
  expect(obj.y).toBe(1);
  expect(obj.x).toBe(2);
});
