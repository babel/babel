var o = "outer";

function f(r = o) {
  {
    function o() {}
  }
  return [r, typeof o];
}
