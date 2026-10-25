function test(a, c) {
  (a?.b as any);
  a?.b!, c;
  (a?.b() satisfies unknown);
}
