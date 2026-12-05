// A function declared in a block is only declared as a `var` of the function
// (Annex B) when its name is not a parameter: the array of the rest
// parameter, declared with `var`, must keep that exclusion.
function f(...a) {
  {
    function a() {}
  }
  return typeof a;
}
expect(f(1)).toBe("object");

function g(...a) {
  switch (a.length) {
    case 1:
      function a() {}
  }
  return typeof a;
}
expect(g(1)).toBe("object");
