import * as lib from "lib";

namespace OnlyAliases {
  export import a = lib.a;
  export import c = lib.b.c;
}

namespace Mixed {
  export const x = 1;
  export import a = lib.a;
  import b = lib.b;
  export import c = b.c;
  export const y = a + c;
}

namespace Nested.Inner {
  export import a = lib.a;
}

class Merged {}
namespace Merged {
  export import a = lib.a;
}

namespace Self {
  export namespace A {
    export const v = 1;
    export import a = A.v;
  }
  export namespace B {
    export import b = Self.A.v;
  }
}
