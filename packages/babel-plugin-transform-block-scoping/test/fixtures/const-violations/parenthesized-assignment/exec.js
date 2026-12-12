expect(function () {
  const a = 1;
  (a) = 2;
}).toThrow('"a" is read-only');

expect(function () {
  const a = 1;
  (a)++;
}).toThrow('"a" is read-only');

expect(function () {
  const a = 1;
  for ((a) of [2]);
}).toThrow('"a" is read-only');
