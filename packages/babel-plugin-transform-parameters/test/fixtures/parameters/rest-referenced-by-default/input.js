function f(c = z.length, ...z) {
  return [c, z];
}

function g(b = (0, a), ...a) {
  function a() {}
  return typeof a;
}
