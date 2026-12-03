// The class is transformed after the private destructuring of its methods
// is lowered: the parameters that @babel/plugin-transform-parameters moves
// afterwards are still initialized where their errors reject the promise.
class K {
  static #x = 1;
  static async m([], ...{ #x: y, ...x }) {
    if (typeof x === "undefined") {
      var x = 2;
    }
    return [y, x];
  }
}

let promise;
expect(() => {
  promise = K.m(null, K);
}).not.toThrow();
return expect(promise).rejects.toThrow(TypeError);
