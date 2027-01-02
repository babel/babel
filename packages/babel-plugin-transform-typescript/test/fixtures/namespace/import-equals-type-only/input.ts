import type * as T from "types";

namespace Types {
  export interface A {}
}

namespace OnlyTypes {
  export import A = Types.A;
  export import B = T.B;
  export import C = Later.C;
}

namespace Mixed {
  namespace Inner {
    export interface D {}
  }
  import A = Types.A;
  export import B = T.B;
  export import C = Later.C;
  export import D = Inner.D;
  export import E = A;
  export const x = 1;
}

namespace Shadowed {
  namespace Types {
    export const a = 1;
  }
  export import a = Types.a;
}

namespace Later {
  export interface C {}
}
