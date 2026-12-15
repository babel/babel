import { count } from "star";
export { count };
export * from "star";
export let a = "local";
export function fn() {}
const value = 42;
export { value as "__proto__", value as "quoted-name" };
export { x as direct } from "named";
export * as ns from "named";
