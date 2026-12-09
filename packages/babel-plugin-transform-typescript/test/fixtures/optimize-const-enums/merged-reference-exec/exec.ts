const enum A {
  x = 1,
}

const enum A {
  y = x + 1,
  z = A.y * 10,
}

expect([A.x, A.y, A.z]).toEqual([1, 2, 20]);
