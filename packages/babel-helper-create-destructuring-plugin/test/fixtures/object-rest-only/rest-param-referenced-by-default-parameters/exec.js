// The default value referencing the rest parameter is only evaluated when the
// argument is missing: the function compiles, and reads the argument.
function f({ ...a }, c = z.length, ...z) {
  return [a, c, z];
}
expect(f({ q: 1 }, 5, 6)).toEqual([{ q: 1 }, 5, [6]]);
// When it is missing, the rest parameter is read in its TDZ
expect(() => f({ q: 1 })).toThrow(ReferenceError);

// So is a later parameter staying in the list
function g({ ...a }, b = c, c) {
  return [a, b, c];
}
expect(() => g({})).toThrow(ReferenceError);
expect(g({}, 1, 2)).toEqual([{}, 1, 2]);
expect(g.length).toBe(1);

// A closure reads it after it is initialized
function h({ ...a }, b = () => z, ...z) {
  return [a, b(), z];
}
expect(h({}, undefined, 1)).toEqual([{}, [1], [1]]);
