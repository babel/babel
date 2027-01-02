type A = keyof.Option;
type B = keyof keyof.Option;
type C = readonly readonly.Option[];
type D = infer.Option extends [infer T] ? T : never;
