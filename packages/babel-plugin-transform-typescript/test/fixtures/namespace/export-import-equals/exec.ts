namespace lib {
  export const a = 1;
  export namespace b {
    export const c = 2;
  }
}

namespace OnlyAliases {
  export import a = lib.a;
  export import c = lib.b.c;
}
expect(OnlyAliases).toEqual({ a: 1, c: 2 });

namespace Mixed {
  export const x = 1;
  export import a = lib.a;
  import b = lib.b;
  export import c = b.c;
  export const y = a + c;
}
expect(Mixed).toEqual({ x: 1, a: 1, c: 2, y: 3 });

namespace Nested.Inner {
  export import a = lib.a;
}
expect(Nested).toEqual({ Inner: { a: 1 } });

class Merged {}
namespace Merged {
  export import a = lib.a;
}
expect(Merged.a).toBe(1);

namespace Self {
  export namespace A {
    export const v = 1;
    export import a = A.v;
  }
  export namespace B {
    export import b = Self.A.v;
  }
}
expect(Self).toEqual({ A: { v: 1, a: 1 }, B: { b: 1 } });
