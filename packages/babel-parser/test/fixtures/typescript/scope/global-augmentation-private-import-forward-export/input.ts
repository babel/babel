export { F as Outside };

declare global {
  namespace N {
    namespace Inner {
      export { F as Inside, Formatter };
      import Formatter = Intl.NumberFormat;
    }
  }
  import F = Intl.Collator;
}
