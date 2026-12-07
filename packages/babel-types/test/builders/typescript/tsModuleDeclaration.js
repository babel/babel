import * as t from "../../../lib/index.js";

describe("builders", function () {
  describe("typescript", function () {
    describe("tsModuleDeclaration", function () {
      it("defaults attributes to null", function () {
        const node = t.tsModuleDeclaration(
          t.identifier("M"),
          t.tsModuleBlock([]),
        );
        expect(node).toHaveProperty("attributes", null);
      });

      it("accepts a TSTypeLiteral as attributes", function () {
        const attributes = t.tsTypeLiteral([
          t.tsPropertySignature(
            t.identifier("type"),
            t.tsTypeAnnotation(t.tsLiteralType(t.stringLiteral("css"))),
          ),
        ]);
        const node = t.tsModuleDeclaration(
          t.identifier("M"),
          t.tsModuleBlock([]),
          attributes,
        );
        expect(node).toHaveProperty("attributes", attributes);
      });

      it("rejects attributes that are not a TSTypeLiteral", function () {
        expect(() =>
          t.tsModuleDeclaration(
            t.identifier("M"),
            t.tsModuleBlock([]),
            t.objectExpression([]),
          ),
        ).toThrowErrorMatchingInlineSnapshot(
          `"Property attributes of TSModuleDeclaration expected node to be of a type ["TSTypeLiteral"] but instead got "ObjectExpression""`,
        );
      });
    });
  });
});
