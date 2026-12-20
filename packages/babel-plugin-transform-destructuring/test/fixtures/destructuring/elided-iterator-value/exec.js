function makeIterable(log, values = [0, 1, 2, 3]) {
  var n = 0;
  return {
    [Symbol.iterator]() {
      return this;
    },
    next() {
      var i = n++;
      log.push("next " + i);
      return {
        done: i >= values.length,
        get value() {
          log.push("value " + i);
          return values[i];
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

log = [];
var innerLog = [];
var [, , [, g], , h] = makeIterable(log, [0, 1, makeIterable(innerLog), 3, 4]);
expect([g, h]).toEqual([1, 4]);
expect(log).toEqual([
  "next 0",
  "next 1",
  "next 2",
  "value 2",
  "next 3",
  "next 4",
  "value 4",
]);
expect(innerLog).toEqual(["next 0", "next 1", "value 1"]);
