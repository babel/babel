// A nested construction from the getter must not overwrite the object or key
// of the outer field initializer.
var log = [];
var nested = false;
var key = {
  toString() {
    return nested ? "b" : "a";
  },
};
var target = {};
function make(name) {
  return {
    get p() {
      if (!nested) {
        nested = true;
        new C();
        nested = false;
      }
      return 0;
    },
    set p(x) {
      log.push(name + ".p = " + x);
    },
  };
}
var objects = { a: make("a"), b: make("b") };

class C {
  key = this[key] ||= 10;
  #object = objects[key].p ||= 10;

  get a() {
    if (!nested) {
      nested = true;
      new C();
      nested = false;
    }
    return 0;
  }
  set a(x) {
    log.push("a = " + x);
  }
  get b() {
    return 0;
  }
  set b(x) {
    log.push("b = " + x);
  }
}

new C();
expect(log).toEqual(["b = 10", "b.p = 10", "a = 10", "b = 10", "b.p = 10", "a.p = 10"]);
