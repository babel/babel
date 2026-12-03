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
const forOfWritten = [1];
for (forOfWritten[3] of [1]);
const forInWritten = [1];
for (forInWritten[3] in {
  k: 1
});
f([].concat(dense), [].concat(pushed), babelHelpers.toConsumableArray(holey), babelHelpers.toConsumableArray(sized), babelHelpers.toConsumableArray(newSized), babelHelpers.toConsumableArray(lengthSet), babelHelpers.toConsumableArray(deleted), babelHelpers.toConsumableArray(indexed), babelHelpers.toConsumableArray(destructured), babelHelpers.toConsumableArray(forOfWritten), babelHelpers.toConsumableArray(forInWritten));
g.apply(void 0, sized);
function rest() {
  for (var _len = arguments.length, args = new Array(_len), _key = 0; _key < _len; _key++) {
    args[_key] = arguments[_key];
  }
  return [].concat(args);
}
for (var partial = new Array(3), i = 0; i < 1; i++) partial[0] = 1;
f(babelHelpers.toConsumableArray(partial));
for (var holeyInit = [, 1], j = 0; j < 1; j++);
f(babelHelpers.toConsumableArray(holeyInit));
for (let inside = new Array(2), k = 0; k < 1; k++) {
  f(babelHelpers.toConsumableArray(inside));
}
function restAfter(a) {
  for (var _len2 = arguments.length, rest = new Array(_len2 > 1 ? _len2 - 1 : 0), _key2 = 1; _key2 < _len2; _key2++) {
    rest[_key2 - 1] = arguments[_key2];
  }
  return [].concat(rest);
}
function restDeleted() {
  for (var _len3 = arguments.length, args = new Array(_len3), _key3 = 0; _key3 < _len3; _key3++) {
    args[_key3] = arguments[_key3];
  }
  delete args[0];
  return babelHelpers.toConsumableArray(args);
}
function nearRest() {
  for (var len = arguments.length, near = new Array(len), key = 0; key < 1; key++) {
    near[key] = arguments[key];
  }
  return babelHelpers.toConsumableArray(near);
}
