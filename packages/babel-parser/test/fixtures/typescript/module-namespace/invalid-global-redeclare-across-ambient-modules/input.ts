declare module "a" {
  let x: string;
  global {
    let x: number;
  }
}

declare module "b" {
  global {
    let x: number;
  }
}
