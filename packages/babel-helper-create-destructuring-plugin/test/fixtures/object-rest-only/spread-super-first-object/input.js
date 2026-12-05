const o = {
  __proto__: p,
  m() {
    ({ v: super.x } = { v: 4 });
    return super.m(...args);
  },
  ...{},
};
