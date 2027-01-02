function f() {
  "use strict";
  return module { with (x) {} };
}
class C {
  x = module { 010; };
}
