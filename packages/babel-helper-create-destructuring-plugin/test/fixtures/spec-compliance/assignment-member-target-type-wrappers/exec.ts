// A member target under type wrappers is still evaluated after the
// right-hand side
let log: string[] = [];
const rhs = (value: any) => (log.push("rhs"), value);
const dst = (): any => (log.push("dst"), {});

({ a: dst().x as any } = rhs({ a: 1 }));
({ a: (dst().x as any) = 1 } = rhs({}));
[dst().x!] = rhs([1]);
({ a: { b: <any>dst().x } } = rhs({ a: { b: 1 } }));
expect(log).toEqual(["rhs", "dst", "rhs", "dst", "rhs", "dst", "rhs", "dst"]);
