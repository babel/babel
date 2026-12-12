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

function createIterable(returnMethod) {
  return {
    [Symbol.iterator]() {
      return {
        next() {
          return { value: 1, done: false };
        },
        return: returnMethod,
      };
    },
  };
}

function returnFunction() {
  return { done: true };
}
returnFunction.call = null;
var [valueWithOwnCall] = createIterable(returnFunction);
var [valueWithNonCallableReturn] = createIterable({
  call() {
    return { done: true };
  },
});
