import defer * as x1 from "x";
import * as x2 from "x";

later(() => {
  use(x1.foo, x2);
});
