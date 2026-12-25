interface A {}
export { A };
export namespace A {
  export const value = 1;
}

type B = string;
export namespace B {
  export const value = 2;
}
export { B, B as Alias };
