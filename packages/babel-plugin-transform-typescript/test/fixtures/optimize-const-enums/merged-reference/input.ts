const enum A {
  x = 1,
}

const enum A {
  y = x + 1,
  z = A.y * 10,
}

function f() {
  const enum A {
    w = 5,
  }
  return A.w;
}

A.x;
A.y;
A.z;
