var returnReads = 0;
var [value] = {
  [Symbol.iterator]() {
    var iterator = {
      next() {
        return { value: 1, done: false };
      },
    };
    Object.defineProperty(iterator, "return", {
      get() {
        returnReads++;
        return function () {
          return { done: true };
        };
      },
    });
    return iterator;
  },
};

expect(value).toBe(1);
expect(returnReads).toBe(1);
