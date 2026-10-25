function method() {
  return this;
}

// The key reassigns the receiver after the method is read
{
  const first = { m: method };
  let o = first;
  expect(o[((o = { m: method }), "m")]?.()).toBe(first);
}
{
  const first = { m: method };
  let o = { p: first };
  expect(o.p[((o = { p: { m: method } }), "m")]?.()).toBe(first);
}

// Parenthesized calls `.bind` the method to its receiver
{
  const first = { m: method };
  let o = first;
  expect((o?.[((o = { m: method }), "m")])()).toBe(first);
}
{
  const first = { m: method };
  let o = { p: first };
  expect((o?.p[((o = { p: { m: method } }), "m")])()).toBe(first);
}
