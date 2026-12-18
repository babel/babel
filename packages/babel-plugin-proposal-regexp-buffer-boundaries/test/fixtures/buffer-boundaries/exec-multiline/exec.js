const whole = /\Afoo\z/um;
expect(whole.test("foo")).toBe(true);
expect(whole.test("bar\nfoo")).toBe(false);
expect(whole.test("foo\nbar")).toBe(false);

const trailing = /foo\Z/um;
expect(trailing.test("foo\n")).toBe(true);
expect(trailing.test("foo\nbar")).toBe(false);
