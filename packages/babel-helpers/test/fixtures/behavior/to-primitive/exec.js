for (const hint of [undefined, "default", "number", "string"]) {
  const [first, second] = hint === "string"
    ? ["toString", "valueOf"]
    : ["valueOf", "toString"];
  const result = Symbol();
  const input = {
    [first]() {
      expect(arguments).toHaveLength(0);
      this[second] = () => result;
      return this;
    },
  };
  expect(babelHelpers.toPrimitive(input, hint)).toBe(result);
}
