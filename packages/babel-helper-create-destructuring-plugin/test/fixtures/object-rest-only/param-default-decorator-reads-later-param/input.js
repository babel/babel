// A decorator is evaluated with its class: `b` is read in its TDZ
function f({ a = class { @(d(b)) m() {} }, ...r }, c = d(), b) {}

// So is the decorator of a parameter
function g({ a = class { m(@(d(b)) x) {} }, ...r }, c = d(), b) {}

// A method may run before `b` is initialized
function h({ a = class { m() { return b; } }, ...r }, c = d(), b) {}
