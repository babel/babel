enum E {
  N = 2,
  Sum = `sum=${N + 1}`,
  Nested = `outer ${`inner ${-N}`}`,
}
