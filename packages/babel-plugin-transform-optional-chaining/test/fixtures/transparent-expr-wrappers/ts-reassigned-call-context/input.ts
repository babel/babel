let a: any = {
  get m() {
    (a as any) = null;
    return fn;
  },
};
a.m?.();

let b: any;
b.m?.();
