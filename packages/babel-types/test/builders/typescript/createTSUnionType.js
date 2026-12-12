import * as t from "../../../lib/index.js";
import generate from "@babel/generator";

describe("builders", function () {
  describe("typescript", function () {
    describe("createTSUnionType", function () {
      const print = types => generate(t.createTSUnionType(types)).code;
      const ref = (name, ...params) =>
        t.tsTypeReference(
          name,
          params.length ? t.tsTypeParameterInstantiation(params) : null,
        );

      it("unwraps type annotations", function () {
        const string = t.tsStringKeyword();
        expect(t.createTSUnionType([t.tsTypeAnnotation(string)])).toBe(string);
      });

      it("returns `any` if it is one of the types", function () {
        expect(print([t.tsStringKeyword(), t.tsAnyKeyword()])).toBe("any");
      });

      it("removes duplicates", function () {
        const a = ref(t.identifier("A"));
        expect(
          print([
            t.tsStringKeyword(),
            a,
            t.tsNumberKeyword(),
            a,
            t.tsStringKeyword(),
          ]),
        ).toBe("A | string | number");
      });

      it("flattens unions", function () {
        const a = ref(t.identifier("A"));
        const union = t.tsUnionType([t.tsNumberKeyword(), a]);
        expect(print([a, union, union, ref(t.identifier("B"))])).toBe(
          "A | B | number",
        );
      });

      it("removes duplicate generics", function () {
        const qualified = () =>
          t.tsQualifiedName(t.identifier("A"), t.identifier("B"));
        expect(
          print([
            ref(t.identifier("Array"), t.tsStringKeyword()),
            ref(qualified(), t.tsStringKeyword()),
            ref(t.identifier("Array"), t.tsStringKeyword()),
            ref(qualified(), t.tsStringKeyword()),
          ]),
        ).toBe("Array<string> | A.B<string>");
      });
    });
  });
});
