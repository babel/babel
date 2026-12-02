export { a, I };

declare global {
  const a: number;
  const b: number;
  interface I {}
  function f(): void;
}

export { b, f };
