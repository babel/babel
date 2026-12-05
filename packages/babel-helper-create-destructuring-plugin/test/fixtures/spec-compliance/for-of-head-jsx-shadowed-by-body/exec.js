// The body declarations don't shadow the tag of a JSX element of the head,
// nor the names referenced by the JSX transform
const React = { createElement: tag => tag };
const Widget = 2;
let res;
for (const { x = <Widget /> } of [{}]) {
  let Widget = 3;
  res = x;
}
expect(res).toBe(2);

for (const { x = <b /> } of [{}]) {
  const React = { createElement: () => "bad" };
  res = x;
}
expect(res).toBe("b");
