function f(C = class { static { this.x = 1; } }) {
  return C.x;
}

expect(f()).toBe(1);
