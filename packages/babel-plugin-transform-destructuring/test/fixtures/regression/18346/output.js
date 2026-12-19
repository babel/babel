var returnReads = 0;
var _Symbol$iterator = {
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
  },
  _Symbol$iterator2 = babelHelpers.slicedToArray(_Symbol$iterator, 1),
  value = _Symbol$iterator2[0];
