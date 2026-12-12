let returnReads = 0;
let returnCalls = 0;

const iterator = {
  next() {
    return { done: false, value: 1 };
  },
  get return() {
    returnReads++;
    const returnMethod = function () {
      returnCalls++;
      expect(this).toBe(iterator);
      return {};
    };
    returnMethod.call = null;
    return returnMethod;
  },
};

const iterable = {
  [Symbol.iterator]() {
    return iterator;
  },
};

for (const value of iterable) break;

expect(returnReads).toBe(1);
expect(returnCalls).toBe(1);

const nonCallableReturnIterable = {
  [Symbol.iterator]() {
    return {
      next() {
        return { done: false, value: 1 };
      },
      return: {
        call() {
          return {};
        },
      },
    };
  },
};

expect(() => {
  for (const value of nonCallableReturnIterable) break;
}).toThrow(TypeError);
