class Base {
  isThis() {
    return this === obj;
  }
  tag() {
    return this === obj;
  }
}
Base.prototype.x = 1;

class Derived extends Base {
  method() {
    return (async () => {
      const results = [(super.isThis)(), (super.tag)`x`];
      (super.y) = 1;
      (super.x) += 1;
      results.push((super.x)++);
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
