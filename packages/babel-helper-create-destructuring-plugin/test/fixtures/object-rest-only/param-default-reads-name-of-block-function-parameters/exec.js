// A sloppy function declared in a block is also declared as `var` by the
// function body (Annex B), which the parameters can't see.
var o = "outer";

function afterLowered({ ...b }, r = o) {
  {
    function o() {}
  }
  return [r, typeof o];
}
expect(afterLowered({})).toEqual(["outer", "function"]);

function inArrayPattern([{ ...b }, r = o]) {
  if (b) {
    function o() {}
  }
  return [r, typeof o];
}
expect(inArrayPattern([{}])).toEqual(["outer", "function"]);

function inLoweredPattern({ r = o, ...b }) {
  switch (1) {
    case 1:
      function o() {}
  }
  return [r, typeof o];
}
expect(inLoweredPattern({})).toEqual(["outer", "function"]);

function inClosure({ r = () => o, ...b }) {
  {
    function o() {}
  }
  return [r(), typeof o];
}
expect(inClosure({})).toEqual(["outer", "function"]);

// Not the functions of nested functions, nor generators
function notHoisted({ r = () => o, ...b }) {
  (function () {
    {
      function o() {}
    }
  })();
  {
    function* o() {}
  }
  return [r(), typeof o];
}
expect(notHoisted({})).toEqual(["outer", "string"]);
