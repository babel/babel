function f({ a = b, ...r }, b) {}
function g({ a = b, ...r }, b = 1) {}
function h({ a = b, ...r }, ...b) {}
function i([{ a = b, ...r }, b]) {}
function j({ ...r }, { a = b }, b) {}

// Read by a closure, which may run before it is initialized
function k({ a = () => b, ...r }, b) {}

// Bound before the pattern
function l(b, [c, { a = b + c, ...r }]) {}
