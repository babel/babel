type OuterTrue<T> = T extends string ? ((infer A) extends infer B ? infer C : infer D) : never;
type OuterFalse<T> = T extends string ? never : (T extends infer U ? infer V : never);
type ConstraintHasValidCond = infer U extends (string extends infer V ? 1 : 0);
type OuterExtendsRestore<T> = T extends (string extends infer A ? 1 : 0) ? infer B : never;
type NestedCheckParen<T> = T extends ((infer U) extends string ? 1 : 0) ? unknown : never;
type SpeculativeCheck = (infer U extends (infer V) ? U : never);