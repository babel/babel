var A = (class {
  #x = 1;
  static y = 2;
});

expect(A.name).toBe("A");
