function f() {
  label: var {} = {};
  "use strict";
  return this;
}

function g() {
  outer: inner: ({} = {});
  "use strict";
  return this;
}

function h(o) {
  with (o) label: var {} = {};
  with (o) label: ({} = {});
  return 1;
}
