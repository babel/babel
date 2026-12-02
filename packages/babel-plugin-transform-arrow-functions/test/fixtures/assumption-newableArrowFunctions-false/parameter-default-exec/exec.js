class B {}

class NoThis extends B {
  constructor(g = () => 1) {
    super();
    this.v = g();
  }
}
expect(new NoThis().v).toBe(1);

class Args extends B {
  constructor(a, g = () => arguments.length) {
    super();
    this.v = g();
  }
}
expect(new Args(1).v).toBe(1);

function receiver(read = () => this) {
  return read;
}
const a = {};
expect(receiver.call(a)()).toBe(a);
expect(() => new (receiver.call(a))()).toThrow(TypeError);
