function test(foo, bar) {
  foo.bar[bar]?.();

  foo.bar().baz[bar]?.();
}
