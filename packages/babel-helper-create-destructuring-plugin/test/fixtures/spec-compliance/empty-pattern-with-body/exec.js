function f(o) {
  with (o) var {} = {};
  with (o) ({} = {});
  label: var {} = {};
  if (o) var {} = {};
  else ({} = {});
  return 1;
}

expect(f({})).toBe(1);
