function f() {
  let x = 1;
  namespace N {
    export const y = 1;
  }
  enum E {
    A,
  }
  {
    function N() {}
  }
  {
    function E() {}
    {
      function N() {}
    }
  }
  {
    function F() {}
  }
}
