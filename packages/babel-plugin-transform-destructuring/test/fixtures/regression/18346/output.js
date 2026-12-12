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
function createIterable(returnMethod) {
  return {
    [Symbol.iterator]() {
      return {
        next() {
          return {
            value: 1,
            done: false
          };
        },
        return: returnMethod
      };
    }
  };
}
function returnFunction() {
  return {
    done: true
  };
}
returnFunction.call = null;
var _createIterable = createIterable(returnFunction),
  _createIterable2 = babelHelpers.slicedToArray(_createIterable, 1),
  valueWithOwnCall = _createIterable2[0];
var _createIterable3 = createIterable({
    call() {
      return {
        done: true
      };
    }
  }),
  _createIterable4 = babelHelpers.slicedToArray(_createIterable3, 1),
  valueWithNonCallableReturn = _createIterable4[0];
