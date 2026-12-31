const afterStart = /(?<=\Afoo)bar(?=\Z)/u;
expect(afterStart.test("foobar")).toBe(true);
expect(afterStart.test("foobar\n")).toBe(true);
expect(afterStart.test("xfoobar")).toBe(false);
expect(afterStart.test("foobarx")).toBe(false);

const inside = /(?<!\A)foo(?!\z)/um;
expect(inside.test("foo")).toBe(false);
expect(inside.test("\nfoo\n")).toBe(true);
expect(inside.test("xfoo")).toBe(false);
expect(inside.test("foox")).toBe(false);
