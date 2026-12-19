declare module "first" {
  export { Formatter };
}

declare module "second" {
  global {
    export import Formatter = Intl.NumberFormat;
  }
}

declare module "third" {
  global {
    export import Formatter = Intl.NumberFormat;
  }
}
