var outer;

function declaredOutside() {
  outer = a();
  class A {
    [outer]() {}
  }
}

function assignedOutside() {
  var key;
  key = b();
  return () => class {
    [key]() {}
  };
}

function sameFunction() {
  var key;
  key = c();
  class A {
    [key]() {}
  }
}
