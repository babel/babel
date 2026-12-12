var o = "outer";

function afterLowered({ ...b }, r = o) {
  {
    function o() {}
  }
  return [r, typeof o];
}

function inLoweredPattern({ r = o, ...b }) {
  {
    function o() {}
  }
  return [r, typeof o];
}

function notHoisted({ r = () => o, ...b }) {
  {
    function* o() {}
  }
  return [r(), typeof o];
}
