function tag() {
  return this;
}
const o = { tag, inner: { tag } };

expect((o?.tag)`x`).toBe(o);
expect((o?.inner.tag)`x`).toBe(o.inner);
expect((o.inner?.tag)`x`).toBe(o.inner);
expect(() => (null?.tag)`x`).toThrow(TypeError);
