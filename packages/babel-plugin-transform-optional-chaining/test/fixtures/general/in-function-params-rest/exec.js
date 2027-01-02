const x = { y: 1 };

function f(...[a = x?.y]) {
  return a;
}

expect(f()).toBe(1);
