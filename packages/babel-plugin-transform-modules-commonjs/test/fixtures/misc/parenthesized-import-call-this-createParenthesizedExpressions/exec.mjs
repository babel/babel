import { f } from "./dep.cjs";

expect((f)()).toBeUndefined();
expect((f)?.()).toBeUndefined();
expect((f)`tagged template`).toBeUndefined();
