function f(...a) {
  {
    function a() {}
  }
  return typeof a;
}

function g(...a) {
  switch (a.length) {
    case 1:
      function a() {}
  }
  return typeof a;
}
