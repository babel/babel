function f(_ref, _ref2) {
  let {
    a = b
  } = _ref;
  let b = _ref2;
  return a;
}
function g(_ref3, _ref4, c) {
  let [a = b] = _ref3;
  let b = _ref4;
  return a;
}
const h = (_ref5, _ref6) => {
  let {
    a = b
  } = _ref5;
  let b = _ref6;
  return a;
};

// Read by a closure, which may run before it is initialized
function i(_ref7, _ref8) {
  let {
    a = () => b
  } = _ref7;
  let b = _ref8;
  return a();
}
