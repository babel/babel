import type { T } from "x";
import { type V } from "x";
import { W } from "x";
export type { X } from "x";
export { type Y } from "x";
export type * from "x";
import defer * as x from "x";

later((w: W) => {
  use(x.foo, w);
});
