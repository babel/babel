type infer = number;
const infer = { a: 1 };
type TypeQuery = typeof infer;
interface I {
  infer: string;
  infer(): void;
}
namespace Ns {
  export type infer = string;
}
type Qualified = Ns.infer;
type ValidInferName<T> = T extends infer infer ? string : number;