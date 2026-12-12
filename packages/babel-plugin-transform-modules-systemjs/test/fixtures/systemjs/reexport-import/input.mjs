export { value as before };
import initial, { count as value } from "dep";
import * as ns from "dep";
export { initial, value as after, ns };
export { other as direct } from "dep";
export default value;
