import Foo = Types.Foo;

declare global {
  namespace Types { interface Foo {} }
  import Foo = Types.Foo;
  export import PublicFoo = Types.Foo;
}

declare global {
  import Foo = Types.Foo;
}

export { PublicFoo };
