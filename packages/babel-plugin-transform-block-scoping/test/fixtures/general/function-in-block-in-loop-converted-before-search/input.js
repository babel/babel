for (var i = 0; i < 1; i++) {
  let g = 1;
  {
    function g() {}
  }
  result = typeof g;
}
