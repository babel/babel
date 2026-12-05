class Base {}
Base.prototype.x = 2;

class Derived extends Base {
  method() {
    let y = 1;
    return (async () => {
      y += super.x;
      return [y, Object.hasOwn(this, "x")];
    })();
  }
}

return new Derived().method().then(result => {
  expect(result).toEqual([3, false]);
});
