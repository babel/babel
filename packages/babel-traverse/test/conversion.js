import { parse } from "@babel/parser";
import * as t from "@babel/types";

import traverse from "../lib/index.js";
import generate from "@babel/generator";

function getPath(code) {
  const ast = parse(code);
  let path;
  traverse(ast, {
    Program: function (_path) {
      path = _path.get("body.0");
      _path.stop();
    },
  });

  return path;
}

function generateCode(path) {
  return generate(path.parentPath.node).code;
}

describe("conversion", function () {
  describe("ensureBlock", function () {
    it("throws converting node without body to block", function () {
      const rootPath = getPath("true;");

      expect(() => {
        rootPath.ensureBlock();
      }).toThrow();
    });

    it("throws converting already block array", function () {
      const rootPath = getPath("function test() { true; }").get("body");
      expect(() => {
        rootPath.ensureBlock();
      }).toThrow();
    });

    it("converts arrow function with expression body to block", function () {
      const rootPath = getPath("() => true").get("expression");
      rootPath.ensureBlock();
      expect(generateCode(rootPath)).toBe("() => {\n  return true;\n};");
    });

    it("preserves arrow function body's context when replaced with a boolean literal", function () {
      const rootPath = getPath("() => true").get("expression");
      const body = rootPath.get("body");
      rootPath.ensureBlock();
      body.replaceWith(t.booleanLiteral(false));
      expect(generateCode(rootPath)).toBe("() => {\n  return false;\n};");
    });

    it("preserves arrow function body's context when replace with multiple nodes", function () {
      const rootPath = getPath("() => true").get("expression");
      const body = rootPath.get("body");
      rootPath.ensureBlock();
      body.replaceWithMultiple([t.booleanLiteral(false), t.emptyStatement()]);
      expect(generateCode(rootPath)).toBe("() => {\n  return false;\n};");
    });

    it("converts for loop with statement body to block", function () {
      const rootPath = getPath("for (;;) true;");
      rootPath.ensureBlock();
      expect(generateCode(rootPath)).toBe("for (;;) {\n  true;\n}");
    });

    it("keeps the paths of a loop body without registering it again", function () {
      const rootPath = getPath("for (;;) a; let a;");
      const body = rootPath.get("body");
      const reference = body.get("expression");
      rootPath.ensureBlock();
      expect(rootPath.get("body.body.0")).toBe(body);
      expect(body.parent).toBe(rootPath.node.body);
      expect(body.scope).toBe(rootPath.get("body").scope);
      expect(body.get("expression")).toBe(reference);
      expect(rootPath.scope.getBinding("a").referencePaths).toEqual([
        reference,
      ]);
    });

    it("moves the paths of a loop body to the scope of the new block", function () {
      const rootPath = getPath("for (;;) if (a) b, () => c;");
      const test = rootPath.get("body.test");
      const arrow = rootPath.get("body.consequent.expression.expressions.1");
      const arrowScope = arrow.scope;
      rootPath.ensureBlock();
      const blockScope = rootPath.get("body").scope;
      expect(blockScope).not.toBe(rootPath.scope);
      expect(test.scope).toBe(blockScope);
      expect(arrow.scope).toBe(arrowScope);
      expect(arrowScope.parent).toBe(blockScope);
    });

    it("keeps the paths of an arrow function body without registering it again", function () {
      const rootPath = getPath("let a; () => a")
        .getSibling(1)
        .get("expression");
      const body = rootPath.get("body");
      rootPath.ensureBlock();
      expect(rootPath.get("body.body.0.argument")).toBe(body);
      expect(body.parent).toBe(rootPath.node.body.body[0]);
      expect(rootPath.scope.getBinding("a").referencePaths).toEqual([body]);
    });

    it("preserves for loop body's context", function () {
      const rootPath = getPath("for (;;) true;");
      const body = rootPath.get("body");
      rootPath.ensureBlock();
      body.replaceWith(t.booleanLiteral(false));
      expect(generateCode(rootPath)).toBe("for (;;) {\n  false;\n}");
    });
  });

  describe("ensureFunctionName", function () {
    function getFunctionPath(code) {
      const ast = parse(code);
      let path;
      traverse(ast, {
        "FunctionExpression|ClassExpression"(_path) {
          path = _path;
          _path.stop();
        },
      });
      return path;
    }

    it("registers the name as a local binding", function () {
      const path = getFunctionPath("var o = { g: function () {} }");
      path.ensureFunctionName(false);
      const binding = path.scope.getOwnBinding("g");
      expect(binding.kind).toBe("local");
      expect(binding.identifier).toBe(path.node.id);
    });

    it("registers the name of a class expression", function () {
      const path = getFunctionPath("var C = class {}");
      path.ensureFunctionName(false);
      expect(path.scope.getOwnBinding("C").kind).toBe("local");
    });

    it("registers the name after renaming a param", function () {
      const path = getFunctionPath("var g = function (g) {}");
      path.ensureFunctionName(false);
      expect(path.node.params[0].name).not.toBe("g");
      expect(path.scope.getOwnBinding("g").kind).toBe("local");
    });

    it("keeps the own binding shadowing the name", function () {
      const path = getFunctionPath("var g = function () { var g; }");
      path.ensureFunctionName(false);
      expect(path.scope.getOwnBinding("g").kind).toBe("var");
    });
  });

  describe("splitExportDeclaration", function () {
    function getModulePath(code) {
      const ast = parse(code, { sourceType: "module" });
      let path;
      traverse(ast, {
        Program(_path) {
          path = _path;
          _path.stop();
        },
      });
      return path;
    }

    it("registers the new specifiers as references of a variable", function () {
      const program = getModulePath("export const a = 1, { b } = c;");
      const exportPath = program.get("body.0");
      exportPath.splitExportDeclaration();
      const specifiers = program.get("body.1.specifiers");
      for (const [i, name] of ["a", "b"].entries()) {
        expect(program.scope.getBinding(name).referencePaths).toEqual([
          specifiers[i].get("local"),
        ]);
      }
    });

    it("registers the new specifier as a reference of a class", function () {
      const program = getModulePath("export class A {}");
      program.get("body.0").splitExportDeclaration();
      expect(program.scope.getBinding("A").referencePaths).toEqual([
        program.get("body.1.specifiers.0.local"),
      ]);
    });

    it("registers the new specifier as a reference of a default export", function () {
      const program = getModulePath("export default function () {}");
      program.get("body.0").splitExportDeclaration();
      expect(generate(program.node).code).toMatchInlineSnapshot(`
        "function _default() {}
        export { _default as default };"
      `);
      expect(program.scope.getBinding("_default").referencePaths).toEqual([
        program.get("body.1.specifiers.0.local"),
      ]);
    });
  });
});
