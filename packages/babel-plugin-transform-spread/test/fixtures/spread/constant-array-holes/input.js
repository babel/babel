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
for (forInWritten[3] in { k: 1 });

f([...dense], [...pushed], [...holey], [...sized], [...newSized], [...lengthSet], [...deleted], [...indexed], [...destructured], [...forOfWritten], [...forInWritten]);
g(...sized);

function rest(...args) {
  return [...args];
}

for (var partial = new Array(3), i = 0; i < 1; i++) partial[0] = 1;
f([...partial]);

for (var holeyInit = [, 1], j = 0; j < 1; j++);
f([...holeyInit]);

for (let inside = new Array(2), k = 0; k < 1; k++) {
  f([...inside]);
}

function restAfter(a, ...rest) {
  return [...rest];
}

function restDeleted(...args) {
  delete args[0];
  return [...args];
}

function nearRest() {
  for (var len = arguments.length, near = new Array(len), key = 0; key < 1; key++) {
    near[key] = arguments[key];
  }
  return [...near];
}
