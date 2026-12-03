function outer() {
  return ({ ...y }, ...[r]) => [y, r];
}

class C {
  f = ({ ...y }, ...[a]) => [y, a];
}
