expect(() => {
  (x as any) = 1;
  let x: number;
}).toThrow(ReferenceError);

expect(() => {
  x!++;
  let x: number;
}).toThrow(ReferenceError);
