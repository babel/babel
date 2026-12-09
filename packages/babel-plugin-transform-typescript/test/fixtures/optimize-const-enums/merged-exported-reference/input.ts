export const enum A {
  x = 1,
}

export const enum A {
  y = x + 1,
  z = A.y * 10,
}
