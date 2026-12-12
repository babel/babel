function f(a, b) {
  a?.b = 1;
  a?.b.c += 2;
  (a?.b) = 3;
  (a?.b) ??= 4;
  if (a?.b = 5) {}
  b = a?.b = 6;
}
