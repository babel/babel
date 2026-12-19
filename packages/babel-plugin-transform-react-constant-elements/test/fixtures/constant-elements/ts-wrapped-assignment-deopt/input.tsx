let a: number | undefined = 1;
let b = 1;

function Component() {
  return <div title={a} data-b={b} />;
}

function update() {
  (a as number) = 2;
  b!++;
}
