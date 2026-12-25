export { A, E, Types };
declare namespace A.Types {}
declare namespace E.Types {}
declare namespace Types.Declared {}
namespace Types.More {
  export interface Shape {}
}
namespace A.B {
  export const value = 1;
}
enum E { Member }
