// A closure of a moved parameter, called before a later parameter is
// initialized, reads it in its TDZ
function f({ ...r }, { a = (() => b)() }, b) {}
expect(() => f({}, {}, 4)).toThrow(ReferenceError);

function g({ ...r }, [a = [0].map(() => b)[0]], b) {}
expect(() => g({}, [], 4)).toThrow(ReferenceError);

function h({ ...r }, [a = new (class { field = b; })().field], b) {}
expect(() => h({}, [], 4)).toThrow(ReferenceError);

function i({ ...r }, { a = (() => (b = 6))() }, b) {}
expect(() => i({}, {}, 4)).toThrow(ReferenceError);
