function rest(b = (a), ...a) {
  return [b, a];
}
expect(rest(1, 2)).toEqual([1, [2]]);
