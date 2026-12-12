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

expect(() => {
  function returnFunction() {
    return { done: true };
  }
  returnFunction.call = null;
  var [valueWithOwnCall] = {
    [Symbol.iterator]() {
      return {
        next() {
          return { value: 1, done: false };
        },
        return: returnFunction,
      };
    },
  };
  expect(valueWithOwnCall).toBe(1);
}).not.toThrow();

expect(() => {
  var [valueWithNonCallableReturn] = {
    [Symbol.iterator]() {
      return {
        next() {
          return { value: 1, done: false };
        },
        return: {
          call() {
            return { done: true };
          },
        },
      };
    },
  };
}).toThrow(TypeError);
