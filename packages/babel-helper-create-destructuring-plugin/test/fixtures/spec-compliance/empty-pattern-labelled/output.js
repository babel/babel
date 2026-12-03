function f() {
  label: ;
  "use strict";
  return this;
}
function g() {
  outer: inner: ;
  "use strict";
  return this;
}
function h(o) {
  with (o) label: ;
  with (o) label: ;
  return 1;
}
