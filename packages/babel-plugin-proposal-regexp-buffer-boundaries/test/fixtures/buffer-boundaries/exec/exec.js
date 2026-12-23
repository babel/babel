const whole = /\Afoo\z/u;
expect(whole.test("foo")).toBe(true);
expect(whole.test("foo\n")).toBe(false);
expect(whole.test("xfoo")).toBe(false);

const trailing = /foo\Z/u;
expect(trailing.test("foo")).toBe(true);
expect(trailing.test("foo\n")).toBe(true);
expect(trailing.test("foo\r\n")).toBe(true);
expect(trailing.test("foo\u2028")).toBe(true);
expect(trailing.test("foo\n\n")).toBe(false);
expect(trailing.test("foo\nbar")).toBe(false);
