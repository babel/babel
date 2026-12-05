import { parse } from "@babel/parser";
import * as t from "@babel/types";
import template from "@babel/template";

import traverse from "../lib/index.js";
import generate from "@babel/generator";

function getPath(code, parserOpts) {
  const ast = parse(code, parserOpts);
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

describe("modification", function () {
  describe("pushContainer", function () {
    it("pushes identifier into params", function () {
      const rootPath = getPath("function test(a) {}");
      rootPath.pushContainer("params", t.identifier("b"));

      expect(generateCode(rootPath)).toBe("function test(a, b) {}");
    });

    it("pushes identifier into block", function () {
      const rootPath = getPath("function test(a) {}");
      const path = rootPath.get("body");
      path.pushContainer("body", t.expressionStatement(t.identifier("b")));

      expect(generateCode(rootPath)).toBe("function test(a) {\n  b;\n}");
    });

    it("properly handles more than one arguments", function () {
      const code = "foo(a, b);";
      const ast = parse(code);
      traverse(ast, {
        CallExpression: function (path) {
          path.pushContainer("arguments", t.identifier("d"));
          expect(generateCode(path)).toBe("foo(a, b, d);");
          path.pushContainer("arguments", t.stringLiteral("s"));
          expect(generateCode(path)).toBe(`foo(a, b, d, "s");`);
        },
      });
    });

    it("should set the correct path.context", function () {
      expect.assertions(2);

      const ast = parse("[b];");
      traverse(ast, {
        skipKeys: ["consequent"],
        ExpressionStatement(path) {
          path.traverse({ Identifier() {}, skipKeys: [] });

          const arr = path.get("expression");
          const x = arr.pushContainer("elements", [
            { type: "Identifier", name: "x" },
          ])[0];

          expect(x.node.name).toBe("x");
          expect(x.opts.skipKeys).toEqual(["consequent"]);
        },
      });
    });
  });
  describe("unshiftContainer", function () {
    it("inserts a string statement that prints as a directive", function () {
      const ast = parse(`foo();`);
      traverse(ast, {
        Program(path) {
          path.unshiftContainer("body", template.statement.ast`"use client"`);
          path.stop();
        },
      });
      const { code } = generate(ast);

      expect(code).toBe(`"use client";\nfoo();`);
      expect(parse(code).program.directives).toHaveLength(1);
    });

    it("keeps a parenthesized string from becoming a directive", function () {
      const ast = parse(`("use strict"); foo();`);
      traverse(ast, {
        Program(path) {
          path.unshiftContainer("body", template.statement.ast`"use client"`);
          path.stop();
        },
      });
      const { code } = generate(ast);

      expect(code).toBe(`"use client";\n("use strict");\nfoo();`);
      expect(parse(code).program.directives.map(d => d.value.value)).toEqual([
        "use client",
      ]);
    });

    it("unshifts identifier into params", function () {
      const rootPath = getPath("function test(a) {}");
      rootPath.unshiftContainer("params", t.identifier("b"));

      expect(generateCode(rootPath)).toBe("function test(b, a) {}");
    });

    it("unshifts identifier into block", function () {
      const rootPath = getPath("function test(a) {}");
      const path = rootPath.get("body");
      path.unshiftContainer("body", t.expressionStatement(t.identifier("b")));

      expect(generateCode(rootPath)).toBe("function test(a) {\n  b;\n}");
    });

    it("properly handles more than one arguments", function () {
      const code = "foo(a, b);";
      const ast = parse(code);
      traverse(ast, {
        CallExpression: function (path) {
          path.unshiftContainer("arguments", t.identifier("d"));
          expect(generateCode(path)).toBe("foo(d, a, b);");
          path.unshiftContainer("arguments", t.stringLiteral("s"));
          expect(generateCode(path)).toBe(`foo("s", d, a, b);`);
        },
      });
    });

    it("should set the correct path.context", function () {
      expect.assertions(2);

      const ast = parse("[b];");
      traverse(ast, {
        skipKeys: ["consequent"],
        ExpressionStatement(path) {
          path.traverse({ Identifier() {}, skipKeys: [] });

          const arr = path.get("expression");
          const x = arr.unshiftContainer("elements", [
            { type: "Identifier", name: "x" },
          ])[0];

          expect(x.node.name).toBe("x");
          expect(x.opts.skipKeys).toEqual(["consequent"]);
        },
      });
    });
  });

  describe("insertBefore", function () {
    it.each([
      ["for ((<X />); false;);", { createParenthesizedExpressions: true }],
      ["for (((<X /> as unknown)!); false;);", { plugins: ["typescript"] }],
    ])(
      "inserts before a wrapped JSX element in a for initializer (%p)",
      (input, options) => {
        const path = getPath(input, {
          ...options,
          plugins: ["jsx", ...(options.plugins ?? [])],
        });
        let element;
        path.traverse({
          JSXElement(p) {
            element ??= p;
          },
        });
        element.insertBefore(t.callExpression(t.identifier("mark"), []));

        expect(generate(path.node).code).toMatch(/\(mark\(\), <X \/>\)/);
      },
    );

    it.each([
      ["f((<X />), 9);", { createParenthesizedExpressions: true }],
      ["f(((<X /> as unknown)!), 9);", { plugins: ["typescript"] }],
    ])(
      "inserts before a wrapped JSX element in a list (%p)",
      (input, options) => {
        const path = getPath(input, {
          ...options,
          plugins: ["jsx", ...(options.plugins ?? [])],
        });
        let element;
        path.traverse({
          JSXElement(p) {
            element ??= p;
          },
        });
        const [inserted] = element.insertBefore(t.numericLiteral(8));

        expect(inserted.listKey).toBe("arguments");
        expect(inserted.key).toBe(0);
        expect(path.node.expression.arguments.map(n => n.type)).toEqual([
          "NumericLiteral",
          expect.any(String),
          "NumericLiteral",
        ]);
      },
    );

    it("inserts before an expression statement wrapped in parentheses", function () {
      const fnPath = getPath("function f() { (42); return 1; }", {
        createParenthesizedExpressions: true,
      });
      const literal = fnPath.get("body.body.0.expression.expression");
      literal.insertBefore(t.returnStatement(t.numericLiteral(8)));

      expect(generateCode(fnPath)).toBe(
        "function f() {\n  return 8;\n  (42);\n  return 1;\n}",
      );
    });

    it("returns inserted path with BlockStatement", function () {
      const rootPath = getPath("if (x) { y; }");
      const path = rootPath.get("consequent.body.0");
      const result = path.insertBefore(t.identifier("b"));

      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(1);
      expect(result[0].node).toEqual(t.identifier("b"));
      expect(generateCode(rootPath)).toBe("if (x) {\n  b\n  y;\n}");
    });

    it("returns inserted path without BlockStatement", function () {
      const rootPath = getPath("if (x) y;");
      const path = rootPath.get("consequent");
      const result = path.insertBefore(t.identifier("b"));

      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(1);
      expect(result[0].node).toEqual(t.identifier("b"));
      expect(generateCode(rootPath)).toBe("if (x) {\n  b\n  y;\n}");
    });

    it("returns inserted path without BlockStatement without ExpressionStatement", function () {
      const rootPath = getPath("if (x) for (var i = 0; i < 0; i++) {}");
      const path = rootPath.get("consequent");
      const result = path.insertBefore(t.identifier("b"));

      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(1);
      expect(result[result.length - 1].node).toEqual(t.identifier("b"));
      expect(generateCode(rootPath)).toBe(
        "if (x) {\n  b\n  for (var i = 0; i < 0; i++) {}\n}",
      );
    });

    it("returns inserted path with BlockStatement without ExpressionStatement", function () {
      const rootPath = getPath("if (x) { for (var i = 0; i < 0; i++) {} }");
      const path = rootPath.get("consequent.body.0");
      const result = path.insertBefore(t.identifier("b"));

      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(1);
      expect(result[result.length - 1].node).toEqual(t.identifier("b"));
      expect(generateCode(rootPath)).toBe(
        "if (x) {\n  b\n  for (var i = 0; i < 0; i++) {}\n}",
      );
    });

    it("returns inserted path with nested JSXElement", function () {
      const ast = parse("<div><span>foo</span></div>", {
        plugins: ["jsx"],
      });
      let path;
      traverse(ast, {
        Program: function (_path) {
          path = _path.get("body.0");
        },
        JSXElement: function (path) {
          const tagName = path.node.openingElement.name.name;
          if (tagName !== "span") return;
          path.insertBefore(
            t.jsxElement(
              t.jsxOpeningElement(t.jsxIdentifier("div"), [], false),
              t.jsxClosingElement(t.jsxIdentifier("div")),
              [],
            ),
          );
        },
      });
      expect(generateCode(path)).toBe(
        "<div><div></div><span>foo</span></div>;",
      );
    });

    describe("when the parent is an export declaration inserts the node before", function () {
      it("the ExportNamedDeclaration", function () {
        const bodyPath = getPath("export function a() {}", {
          sourceType: "module",
        }).parentPath;
        const fnPath = bodyPath.get("body.0.declaration");
        fnPath.insertBefore(t.identifier("x"));

        expect(bodyPath.get("body")).toHaveLength(2);
        expect(bodyPath.get("body.0").node).toEqual(t.identifier("x"));
      });

      it("the ExportDefaultDeclaration, if a declaration is exported", function () {
        const bodyPath = getPath("export default function () {}", {
          sourceType: "module",
        }).parentPath;
        const fnPath = bodyPath.get("body.0.declaration");
        fnPath.insertBefore(t.identifier("x"));

        expect(bodyPath.get("body")).toHaveLength(2);
        expect(bodyPath.get("body.0").node).toEqual(t.identifier("x"));
      });

      it("the exported expression", function () {
        const declPath = getPath("export default fn();", {
          sourceType: "module",
        });
        const path = declPath.get("declaration");
        path.insertBefore(t.identifier("x"));

        expect(generateCode(declPath)).toBe("export default (x, fn());");
      });
    });
  });

  describe("insertAfter", function () {
    it("does not treat the type of an assertion in a for initializer as the initializer", function () {
      const path = getPath("for (run() as number; false;);", {
        plugins: ["typescript"],
      });
      const type = path.get("init.typeAnnotation");

      expect(() => type.insertAfter(t.numericLiteral(8))).toThrow();
      expect(generate(path.parentPath.node).code).toBe(
        "for (run() as number; false;);",
      );
    });

    it.each([
      ["for ((<X />); false;);", { createParenthesizedExpressions: true }],
      ["for (((<X /> as unknown)!); false;);", { plugins: ["typescript"] }],
    ])(
      "inserts after a wrapped JSX element in a for initializer (%p)",
      (input, options) => {
        const path = getPath(input, {
          ...options,
          plugins: ["jsx", ...(options.plugins ?? [])],
        });
        let element;
        path.traverse({
          JSXElement(p) {
            element ??= p;
          },
        });
        element.insertAfter(t.callExpression(t.identifier("mark"), []));

        expect(generate(path.node).code).toMatch(
          /\(_temp = <X \/>, mark\(\), _temp\)/,
        );
      },
    );

    it.each([
      ["f((<X />), 9);", { createParenthesizedExpressions: true }],
      ["f(((<X /> as unknown)!), 9);", { plugins: ["typescript"] }],
    ])(
      "inserts after a wrapped JSX element in a list (%p)",
      (input, options) => {
        const path = getPath(input, {
          ...options,
          plugins: ["jsx", ...(options.plugins ?? [])],
        });
        let element;
        path.traverse({
          JSXElement(p) {
            element ??= p;
          },
        });
        const [inserted] = element.insertAfter(t.numericLiteral(8));

        expect(inserted.listKey).toBe("arguments");
        expect(inserted.key).toBe(1);
        expect(path.node.expression.arguments.map(n => n.type)).toEqual([
          expect.any(String),
          "NumericLiteral",
          "NumericLiteral",
        ]);
      },
    );

    it.each([
      ["no option", {}],
      [
        "createParenthesizedExpressions",
        { createParenthesizedExpressions: true },
      ],
    ])(
      "inserts a statement after a sequence expression statement (%s)",
      (_, options) => {
        const fnPath = getPath(
          "function f() { ((1, 42)); return 1; }",
          options,
        );
        let sequence;
        fnPath.traverse({
          SequenceExpression(path) {
            sequence = path;
          },
        });
        sequence.insertAfter(t.returnStatement(t.numericLiteral(8)));

        expect(fnPath.get("body.body.1").isReturnStatement()).toBe(true);
        expect(fnPath.node.body.body[1].argument.value).toBe(8);
      },
    );

    it("inserts after an expression statement wrapped in parentheses", function () {
      const fnPath = getPath("function f() { (42); return 1; }", {
        createParenthesizedExpressions: true,
      });
      const literal = fnPath.get("body.body.0.expression.expression");
      literal.insertAfter(t.returnStatement(t.numericLiteral(8)));

      expect(generateCode(fnPath)).toBe(
        "function f() {\n  (42);\n  return 8;\n  return 1;\n}",
      );
    });

    it("inserts after an expression hidden in a sequence through parentheses", function () {
      const path = getPath("((x++), 9);", {
        createParenthesizedExpressions: true,
      });
      const update = path.get("expression.expression.expressions.0.expression");
      update.insertAfter(t.numericLiteral(8));

      expect(generateCode(path)).toBe("((x++, 8), 9);");
    });

    it("returns inserted path with BlockStatement with ExpressionStatement", function () {
      const rootPath = getPath("if (x) { y; }");
      const path = rootPath.get("consequent.body.0");
      const result = path.insertAfter(t.identifier("b"));

      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(1);
      expect(result[result.length - 1].node).toEqual(t.identifier("b"));
      expect(generateCode(rootPath)).toBe("if (x) {\n  y;\n  b\n}");
    });

    it("returns inserted path without BlockStatement with ExpressionStatement", function () {
      const rootPath = getPath("if (x) y;");
      const path = rootPath.get("consequent");
      const result = path.insertAfter(t.identifier("b"));

      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(1);
      expect(result[result.length - 1].node).toEqual(t.identifier("b"));
      expect(generateCode(rootPath)).toBe("if (x) {\n  y;\n  b\n}");
    });

    it("returns inserted path without BlockStatement without ExpressionStatement", function () {
      const rootPath = getPath("if (x) for (var i = 0; i < 0; i++) {}");
      const path = rootPath.get("consequent");
      const result = path.insertAfter(t.identifier("b"));

      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(1);
      expect(result[result.length - 1].node).toEqual(t.identifier("b"));
      expect(generateCode(rootPath)).toBe(
        "if (x) {\n  for (var i = 0; i < 0; i++) {}\n  b\n}",
      );
    });

    it("returns inserted path with BlockStatement without ExpressionStatement", function () {
      const rootPath = getPath("if (x) { for (var i = 0; i < 0; i++) {} }");
      const path = rootPath.get("consequent.body.0");
      const result = path.insertAfter(t.identifier("b"));

      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(1);
      expect(result[result.length - 1].node).toEqual(t.identifier("b"));
      expect(generateCode(rootPath)).toBe(
        "if (x) {\n  for (var i = 0; i < 0; i++) {}\n  b\n}",
      );
    });

    it("returns inserted path with nested JSXElement", function () {
      const ast = parse("<div><span>foo</span></div>", {
        plugins: ["jsx"],
      });
      let path;
      traverse(ast, {
        Program: function (_path) {
          path = _path.get("body.0");
        },
        JSXElement: function (path) {
          const tagName = path.node.openingElement.name.name;
          if (tagName !== "span") return;
          path.insertAfter(
            t.jsxElement(
              t.jsxOpeningElement(t.jsxIdentifier("div"), [], false),
              t.jsxClosingElement(t.jsxIdentifier("div")),
              [],
            ),
          );
        },
      });
      expect(generateCode(path)).toBe(
        "<div><span>foo</span><div></div></div>;",
      );
    });

    describe("after an assignment expression", function () {
      function insertAfterAssignment(code) {
        const ast = parse(code);
        traverse(ast, {
          AssignmentExpression(path) {
            path.insertAfter(t.callExpression(t.identifier("h"), []));
            path.stop();
          },
        });
        return generate(ast).code;
      }

      it("reuses a var of the current block assigned once", function () {
        expect(
          insertAfterAssignment("function k() { { var x; foo(x = g()); } }"),
        ).toMatchInlineSnapshot(`
          "function k() {
            {
              var x;
              foo((x = g(), h(), x));
            }
          }"
        `);
      });

      it("stores the value of a function assigned in its own body", function () {
        expect(insertAfterAssignment("function f() { foo(f = g()); }"))
          .toMatchInlineSnapshot(`
            "function f() {
              var _temp;
              foo((_temp = f = g(), h(), _temp));
            }"
          `);
      });
    });

    it("keeps the value of an assignment whose target the inserted node assigns", function () {
      // A `var` declared in a nested block, and one in the function scope
      for (const body of ["{ var x; return x = 1; }", "var x; return x = 1;"]) {
        const fnPath = getPath(`function f() { ${body} }`);
        let assignment;
        fnPath.traverse({
          AssignmentExpression(path) {
            assignment = path;
            path.stop();
          },
        });
        assignment.insertAfter(
          t.assignmentExpression("=", t.identifier("x"), t.numericLiteral(2)),
        );

        expect(generateCode(assignment.parentPath)).toMatch(
          /return _temp = x = 1, x = 2, _temp;/,
        );
      }
    });

    it("keeps the value of an assignment whose target the inserted declaration initializes", function () {
      const fnPath = getPath("function f() { { var x; return x = 1; } }");
      let assignment;
      fnPath.traverse({
        AssignmentExpression(path) {
          assignment = path;
          path.stop();
        },
      });
      assignment.insertAfter(
        t.variableDeclaration("var", [
          t.variableDeclarator(t.identifier("x"), t.numericLiteral(2)),
        ]),
      );

      expect(generateCode(assignment.parentPath)).toMatch(
        /return _temp = x = 1, x = 2, _temp;/,
      );
    });

    it("reads again the target of an assignment that the inserted node does not assign", function () {
      const fnPath = getPath("function f() { { var x; return x = 1; } }");
      let assignment;
      fnPath.traverse({
        AssignmentExpression(path) {
          assignment = path;
          path.stop();
        },
      });
      assignment.insertAfter(
        t.callExpression(t.identifier("g"), [t.identifier("x")]),
      );

      expect(generateCode(assignment.parentPath)).toMatch(
        /return x = 1, g\(x\), x;/,
      );
    });

    describe("when the parent is an export declaration inserts the node after", function () {
      it("the ExportNamedDeclaration", function () {
        const bodyPath = getPath("export function a() {}", {
          sourceType: "module",
        }).parentPath;
        const fnPath = bodyPath.get("body.0.declaration");
        fnPath.insertAfter(t.identifier("x"));

        expect(bodyPath.get("body")).toHaveLength(2);
        expect(bodyPath.get("body.1").node).toEqual(
          t.expressionStatement(t.identifier("x")),
        );
      });

      it("the ExportDefaultDeclaration, if a declaration is exported", function () {
        const bodyPath = getPath("export default function () {}", {
          sourceType: "module",
        }).parentPath;
        const fnPath = bodyPath.get("body.0.declaration");
        fnPath.insertAfter(t.identifier("x"));

        expect(bodyPath.get("body")).toHaveLength(2);
        expect(bodyPath.get("body.1").node).toEqual(
          t.expressionStatement(t.identifier("x")),
        );
      });

      it("the exported expression", function () {
        const bodyPath = getPath("export default fn();", {
          sourceType: "module",
        }).parentPath;
        const path = bodyPath.get("body.0.declaration");
        path.insertAfter(t.identifier("x"));

        expect(generateCode({ parentPath: bodyPath })).toBe(
          "var _temp;\nexport default (_temp = fn(), x, _temp);",
        );
      });

      it("edge case for babel-plugin-jest-hoist", function () {
        let varsHoistPoint;
        let i = 0;
        const logs = [[], []];
        traverse(parse(`{a;}`), {
          BlockStatement(path) {
            [varsHoistPoint] = path.unshiftContainer(
              "body",
              t.emptyStatement(),
            );
            path.traverse({
              Identifier(path) {
                if (i++ >= 5) {
                  return;
                }
                logs[0].push(path.node.name);
                varsHoistPoint.insertBefore(t.identifier("b"));
              },
            });
          },
        });
        i = 0;
        traverse(parse(`{a;}`), {
          BlockStatement(path) {
            [varsHoistPoint] = path.unshiftContainer(
              "body",
              t.emptyStatement(),
            );
            path.traverse({
              enter() {},
              Identifier(path) {
                if (i++ >= 5) {
                  return;
                }
                logs[1].push(path.node.name);
                varsHoistPoint.insertBefore(t.identifier("b"));
              },
            });
          },
        });

        expect(logs[0]).toEqual(["a", "b", "b", "b", "b"]);
        expect(logs[1]).toEqual(["a", "b", "b", "b", "b"]);
      });
    });
  });
});
