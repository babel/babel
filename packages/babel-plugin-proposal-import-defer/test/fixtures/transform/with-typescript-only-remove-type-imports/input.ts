import defer * as x from "x";
import * as y from "y";
import { type T } from "x";

later(() => {
  use(x.foo, y);
});
