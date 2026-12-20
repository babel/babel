function makeIterable(log) {
  var n = 0;
  return {
    [Symbol.iterator]() {
      return this;
    },
    next() {
      var i = n++;
      log.push("next " + i);
      return {
        done: i >= 4,
        get value() {
          log.push("value " + i);
          return i;
        },
      };
    },
  };
}

var log = [];
var [,] = makeIterable(log);
expect(log).toEqual(["next 0"]);

log = [];
var [a, , b] = makeIterable(log);
expect([a, b]).toEqual([0, 2]);
expect(log).toEqual(["next 0", "value 0", "next 1", "next 2", "value 2"]);

log = [];
var [c, ,] = makeIterable(log);
expect(c).toBe(0);
expect(log).toEqual(["next 0", "value 0", "next 1"]);

log = [];
var [, d, ...rest] = makeIterable(log);
expect(d).toBe(1);
expect(rest).toEqual([2, 3]);
expect(log).toEqual([
  "next 0",
  "next 1",
  "value 1",
  "next 2",
  "value 2",
  "next 3",
  "value 3",
  "next 4",
]);

log = [];
var [e, f] = makeIterable(log);
expect([e, f]).toEqual([0, 1]);
expect(log).toEqual(["next 0", "value 0", "next 1", "value 1"]);

var [, g] = { length: 2, 0: "x", 1: "y" };
expect(g).toBe("y");
