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

      it("defaults kind to namespace, declare and attributes to null", function () {
        const node = t.tsModuleDeclaration(
          t.identifier("M"),
          t.tsModuleBlock([]),
        );
        expect(node).toHaveProperty("kind", "namespace");
        expect(node).toHaveProperty("declare", null);
        expect(node).toHaveProperty("attributes", null);
      });

      it("accepts kind", function () {
        const node = t.tsModuleDeclaration(
          t.stringLiteral("m"),
          t.tsModuleBlock([]),
          "module",
        );
        expect(node).toHaveProperty("kind", "module");
        expect(node).toHaveProperty("id.value", "m");
      });

      it("rejects a string id when kind is namespace", function () {
        expect(() =>
          t.tsModuleDeclaration(
            t.stringLiteral("m"),
            t.tsModuleBlock([]),
            "namespace",
          ),
        ).toThrowErrorMatchingInlineSnapshot(
          `"TSModuleDeclaration of kind 'namespace' cannot have a StringLiteral id."`,
        );
      });

      it("rejects an invalid kind", function () {
        expect(() =>
          t.tsModuleDeclaration(t.identifier("M"), t.tsModuleBlock([]), "foo"),
        ).toThrowErrorMatchingInlineSnapshot(
          `"Property kind expected value to be one of ["global","namespace","module"] but got "foo""`,
        );
      });

      it("accepts declare", function () {
        const node = t.tsModuleDeclaration(
          t.stringLiteral("m"),
          t.tsModuleBlock([]),
          "module",
          true,
        );
        expect(node).toHaveProperty("declare", true);
      });

      it("rejects a non-boolean declare", function () {
        expect(() =>
          t.tsModuleDeclaration(
            t.identifier("M"),
            t.tsModuleBlock([]),
            "namespace",
            "yes",
          ),
        ).toThrowErrorMatchingInlineSnapshot(
          `"Property declare expected type of boolean but got string"`,
        );
      });

      it("accepts import attributes", function () {
        const attributes = [
          t.importAttribute(t.identifier("type"), t.stringLiteral("css")),
        ];
        const node = t.tsModuleDeclaration(
          t.stringLiteral("*.css"),
          t.tsModuleBlock([]),
          "module",
          true,
          attributes,
        );
        expect(node).toHaveProperty("attributes", attributes);
      });

      it.each([
        ["namespace", t.identifier("N")],
        ["global", t.identifier("global")],
      ])("rejects attributes when kind is %s", function (kind, id) {
        expect(() =>
          t.tsModuleDeclaration(id, t.tsModuleBlock([]), kind, true, []),
        ).toThrow(
          `TSModuleDeclaration of kind '${kind}' cannot have attributes.`,
        );
      });

      it("rejects attributes that are not import attributes", function () {
        expect(() =>
          t.tsModuleDeclaration(
            t.stringLiteral("*.css"),
            t.tsModuleBlock([]),
            "module",
            true,
            [t.objectProperty(t.identifier("type"), t.stringLiteral("css"))],
          ),
        ).toThrowErrorMatchingInlineSnapshot(
          `"Property attributes[0] of TSModuleDeclaration expected node to be of a type ["ImportAttribute"] but instead got "ObjectProperty""`,
        );
      });
    });
  });
});
