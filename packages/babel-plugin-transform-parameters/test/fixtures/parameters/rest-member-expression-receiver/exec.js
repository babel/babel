function isRestArray() {
  return Array.isArray(this);
}

function call(...rest) {
  return rest[0]();
}

function optionalCall(...rest) {
  return rest[0]?.();
}

function tag(...rest) {
  return rest[0]`x`;
}

expect(call(isRestArray)).toBe(true);
expect(optionalCall(isRestArray)).toBe(true);
expect(tag(isRestArray)).toBe(true);
