function createIterator() {
  const log = { reads: 0, advances: 0, returns: 0 };
  const iterator = {
    [Symbol.iterator]() {
      return this;
    },
    next() {
      const value = ++log.advances;
      return {
        done: false,
        get value() {
          log.reads++;
          return value;
        },
      };
    },
    return() {
      log.returns++;
      return {};
    },
  };
  return { iterator, log };
}

function createFiniteIterator(length) {
  const log = { reads: 0, advances: 0 };
  let i = 0;
  const iterator = {
    [Symbol.iterator]() {
      return this;
    },
    next() {
      if (i >= length) return { done: true };
      const value = ++i;
      log.advances++;
      return {
        done: false,
        get value() {
          log.reads++;
          return value;
        },
      };
    },
  };
  return { iterator, log };
}

// Elided elements advance the iterator without reading result.value.
{
  const { iterator, log } = createIterator();
  const [,] = iterator;
  expect(log).toEqual({ reads: 0, advances: 1, returns: 1 });
}

{
  const { iterator, log } = createIterator();
  const [, x] = iterator;
  expect(x).toBe(2);
  expect(log).toEqual({ reads: 1, advances: 2, returns: 1 });
}

{
  const { iterator, log } = createIterator();
  const [x, , y] = iterator;
  expect(x).toBe(1);
  expect(y).toBe(3);
  expect(log).toEqual({ reads: 2, advances: 3, returns: 1 });
}

{
  const { iterator, log } = createIterator();
  const [x, ,] = iterator;
  expect(x).toBe(1);
  expect(log).toEqual({ reads: 1, advances: 2, returns: 1 });
}

{
  let nextGets = 0;
  const iterator = {
    [Symbol.iterator]() {
      return this;
    },
    get next() {
      nextGets++;
      return () => ({ done: false, get value() {} });
    },
  };
  const [,] = iterator;
  expect(nextGets).toBe(1);
}

// Rest still reads every value, while holes before it do not.
{
  const { iterator, log } = createFiniteIterator(3);
  const [...rest] = iterator;
  expect(rest).toEqual([1, 2, 3]);
  expect(log).toEqual({ reads: 3, advances: 3 });
}

{
  const { iterator, log } = createFiniteIterator(4);
  const [x, , ...rest] = iterator;
  expect(x).toBe(1);
  expect(rest).toEqual([3, 4]);
  expect(log).toEqual({ reads: 3, advances: 4 });
}

{
  const { iterator, log } = createFiniteIterator(3);
  const [, ...rest] = iterator;
  expect(rest).toEqual([2, 3]);
  expect(log).toEqual({ reads: 2, advances: 3 });
}

// Rest captures the iterator's next method exactly once.
{
  let nextGets = 0;
  const iterator = {
    [Symbol.iterator]() {
      return this;
    },
    get next() {
      nextGets++;
      let i = 0;
      return () => (i++ < 2 ? { done: false, value: i } : { done: true });
    },
  };
  const [, ...rest] = iterator;
  expect(rest).toEqual([2]);
  expect(nextGets).toBe(1);
}

// A non-object iterator result is rejected without closing the iterator.
{
  let returns = 0;
  const iterator = {
    [Symbol.iterator]() {
      return this;
    },
    next() {
      return 1;
    },
    return() {
      returns++;
      return {};
    },
  };
  expect(() => {
    const [, ...rest] = iterator;
    return rest;
  }).toThrow(TypeError);
  expect(returns).toBe(0);
}

// Iterator operation failures propagate without calling return().
{
  let returns = 0;
  let advances = 0;
  const iterator = {
    [Symbol.iterator]() {
      return this;
    },
    next() {
      if (advances++ === 1) throw new Error("boom");
      return { done: false, value: advances };
    },
    return() {
      returns++;
      return {};
    },
  };
  expect(() => {
    const [, ...rest] = iterator;
    return rest;
  }).toThrow("boom");
  expect(returns).toBe(0);
}
