class C {
  #p;

  static read(obj) {
    const { #p: unused, ...rest } = obj;
    return rest;
  }
}

expect(() => C.read({})).toThrow(TypeError);
expect(C.read(new C())).toEqual({});
