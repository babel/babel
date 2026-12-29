"use strict";

const instances = [];
for (let i = 0; i < 2; i++) {
  for (const C of [
    class {
      #m() {
        return i;
      }
      get #x() {
        return this.#m();
      }
      read() {
        return this.#x;
      }
    },
  ]) {
    instances.push(new C());
  }
}
expect(instances.map(o => o.read())).toEqual([0, 1]);

let x = 0;
let result;
for (let x = 42, C = class {
  #m() {
    return x;
  }
  read() {
    return this.#m();
  }
}; x === 42; x++) {
  result = new C().read();
}
expect(result).toBe(42);
