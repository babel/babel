let reads = 0;
let calls = 0;
const iterator = {
  next() {
    return { done: false, value: 42 };
  },
  get return() {
    reads++;
    return close;
  },
};

function close() {
  expect(this).toBe(iterator);
  calls++;
  return {};
}
close.call = undefined;

const [value] = {
  [Symbol.iterator]() {
    return iterator;
  },
};

expect(value).toBe(42);
expect(reads).toBe(1);
expect(calls).toBe(1);
