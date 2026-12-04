function isRestArray() {
  return Array.isArray(this);
}

function call(...rest) {
  return (rest[0])();
}

function optionalCall(...rest) {
  return (rest[0])?.();
}

function tag(...rest) {
  return (rest[0])`x`;
}

function newExp(...rest) {
  return new (rest[0])();
}

expect(call(isRestArray)).toBe(true);
expect(optionalCall(isRestArray)).toBe(true);
expect(tag(isRestArray)).toBe(true);
expect(newExp(function () { this.x = 1; })).toEqual({ x: 1 });
