export { A as X, B as Y, C as Z };
declare var A: number;
export namespace A {
  export interface I {}
}

declare var B: number;
export namespace B {
  export const value = 1;
}

declare var C: number;
var C = 2;
