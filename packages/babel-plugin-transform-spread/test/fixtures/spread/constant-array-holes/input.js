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

f([...dense], [...pushed], [...holey], [...sized], [...newSized], [...lengthSet], [...deleted], [...indexed], [...destructured]);
g(...sized);

function rest(...args) {
  return [...args];
}
