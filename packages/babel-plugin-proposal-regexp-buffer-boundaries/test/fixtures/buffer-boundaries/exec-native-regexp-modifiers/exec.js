const start = /(?m:\Afoo)/u;
expect(start.test("foo")).toBe(true);
expect(start.test("bar\nfoo")).toBe(false);

const end = /(?m:foo\z)/u;
expect(end.test("foo")).toBe(true);
expect(end.test("foo\nbar")).toBe(false);

const trailing = /(?m:foo\Z)/u;
expect(trailing.test("foo\n")).toBe(true);
expect(trailing.test("foo\nbar")).toBe(false);

const outer = /(?-m:\Afoo\Z)/um;
expect(outer.test("foo\n")).toBe(true);
expect(outer.test("bar\nfoo")).toBe(false);
expect(outer.test("foo\nbar")).toBe(false);
