var A = class {
  [a()] = 1;
  [b()]() {}
};

var createClass = () => class {
  [c()] = 1;
  [d()]() {}
};
