// The default value of an element following a nested object rest is
// evaluated after the object rest copy.
const log = [];
const source = { get x() { log.push("get"); return 1; } };
const d = () => (log.push("default"), 2);
function f([{ a: [{ ...b }, c = d()] }]) {
  return [b, c];
}
expect(f([{ a: [source] }])).toEqual([{ x: 1 }, 2]);
expect(log).toEqual(["get", "default"]);
