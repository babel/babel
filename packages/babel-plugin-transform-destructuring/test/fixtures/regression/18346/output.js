var returnReads = 0;
var value = babelHelpers.slicedToArray({
  [Symbol.iterator]() {
    var iterator = {
      next() {
        return {
          value: 1,
          done: false
        };
      }
    };
    Object.defineProperty(iterator, "return", {
      get() {
        returnReads++;
        return function () {
          return {
            done: true
          };
        };
      }
    });
    return iterator;
  }
}, 1)[0];
