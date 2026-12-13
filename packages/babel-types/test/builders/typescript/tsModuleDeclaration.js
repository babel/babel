import * as t from "../../../lib/index.js";

describe("builders", function () {
  describe("typescript", function () {
    describe("tsModuleDeclaration", function () {
      it("defaults body to null", function () {
        const node = t.tsModuleDeclaration(t.identifier("M"));
        expect(node).toHaveProperty("body", null);
      });

      it("accepts a shorthand ambient module without body", function () {
        const node = t.tsModuleDeclaration(
          t.identifier("M"),
          t.tsModuleBlock([]),
        );
        node.kind = "module";
        node.id = t.stringLiteral("m");
        delete node.body;
        expect(() => t.validate(node, "body", node.body)).not.toThrow();
      });

      it("rejects a body that is not a module block", function () {
        expect(() =>
          t.tsModuleDeclaration(t.identifier("M"), t.blockStatement([])),
        ).toThrowErrorMatchingInlineSnapshot(
          `"Property body of TSModuleDeclaration expected node to be of a type ["TSModuleBlock"] but instead got "BlockStatement""`,
        );
      });
    });
  });
});
