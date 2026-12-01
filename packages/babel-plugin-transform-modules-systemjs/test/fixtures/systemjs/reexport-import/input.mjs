export { value as before };
import initial, { count as value, toString as method } from "dep";
export { initial, value as after, method };
export { count as direct } from "dep";
export default value;
export * from "other";
