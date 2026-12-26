var x = "outside";

function f(...[a = x]) {
  var x = "inside";
  return a;
}

expect(f()).toBe("outside");
