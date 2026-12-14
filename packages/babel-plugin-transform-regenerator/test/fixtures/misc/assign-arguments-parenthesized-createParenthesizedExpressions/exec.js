function* gen() {
  (arguments) = 42;
  yield arguments;
}

expect(gen().next().value).toBe(42);
