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
