function f() {
  for (var _len = arguments.length, a = new Array(_len), _key = 0; _key < _len; _key++) {
    a[_key] = arguments[_key];
  }
  {
    let a;
    {
      function a() {}
    }
  }
  return typeof a;
}
function g() {
  for (var _len2 = arguments.length, a = new Array(_len2), _key2 = 0; _key2 < _len2; _key2++) {
    a[_key2] = arguments[_key2];
  }
  {
    const _discriminant = a.length;
    {
      let a;
      switch (_discriminant) {
        case 1:
          function a() {}
      }
    }
  }
  return typeof a;
}
