var Cl = /*#__PURE__*/(() => {
  "use strict";

  class Cl {
    test() {
      return _privateStaticMethod.call(Cl);
    }
  }
  async function _privateStaticMethod() {
    return 2;
  }
  return Cl;
})();
return new Cl().test().then(val => {
  expect(val).toBe(2);
});
