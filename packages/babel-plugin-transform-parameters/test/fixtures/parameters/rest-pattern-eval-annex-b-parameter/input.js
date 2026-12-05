function f(...[a]) {
  eval("");
  {
    function a() {}
  }
  return typeof a;
}

function g(x = () => a, ...a) {
  eval("");
  {
    function a() {}
  }
  return [typeof a, typeof x()];
}
