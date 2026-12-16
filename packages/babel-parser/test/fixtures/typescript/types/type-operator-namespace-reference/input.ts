type KeyofOption = keyof.Option;
type UniqueOption = unique.Option<number>;
type ReadonlyOption = readonly.Option;
type OptionKeys = keyof keyof.Option;
type OptionElement = infer.Option extends [infer T] ? T : never;
type ReadonlyOptions = readonly readonly.Option[];
type NewLine = keyof
  .Option;

type TupleKeys = keyof [number];
type NumberKeys = keyof .5;
type NumberKeysNoSpace = keyof.5;
declare const tag: unique symbol;

f<keyof.Option>(x);
new Route<readonly.Option>();
