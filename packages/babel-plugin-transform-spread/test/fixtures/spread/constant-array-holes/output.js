const dense = [1, 2];
const pushed = [1];
pushed.push(2);
const holey = [, 1];
const sized = Array(3);
const newSized = new Array(3);
const lengthSet = [1];
lengthSet.length = 3;
const deleted = [1, 2];
delete deleted[0];
const indexed = [1];
indexed[3] = 1;
const destructured = [1];
[destructured[3]] = [1];
f([].concat(dense), [].concat(pushed), babelHelpers.toConsumableArray(holey), babelHelpers.toConsumableArray(sized), babelHelpers.toConsumableArray(newSized), babelHelpers.toConsumableArray(lengthSet), babelHelpers.toConsumableArray(deleted), babelHelpers.toConsumableArray(indexed), babelHelpers.toConsumableArray(destructured));
g.apply(void 0, sized);
function rest() {
  for (var _len = arguments.length, args = new Array(_len), _key = 0; _key < _len; _key++) {
    args[_key] = arguments[_key];
  }
  return [].concat(args);
}
