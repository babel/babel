declare module "inner" {
  import { value } from "dep";
  export function read(): typeof value;
}
export { value };
