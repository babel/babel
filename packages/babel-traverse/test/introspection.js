import { parse } from "@babel/parser";

import traverse from "../lib/index.js";

function getPath(code, options = { sourceType: "script" }) {
  const ast = parse(code, options);
  let path;
  traverse(ast, {
    Program: function (_path) {
      path = _path;
      _path.stop();
    },
  });
  return path;
}

describe("path/introspection", function () {
  describe("isInStrictMode", function () {
    describe("classes", function () {
      it("returns parent's strictness for class", function () {
        let program = getPath("class Test extends Super {}");
        let klass = program.get("body.0");
        expect(klass.isInStrictMode()).toBeFalsy();

        program = getPath(`"use strict"; class Test extends Super {}`);
        klass = program.get("body.0");
        expect(klass.isInStrictMode()).toBeTruthy();
      });

      it("returns true for class id", function () {
        const program = getPath("class Test extends Super {}");
        const id = program.get("body.0.id");
        expect(id.isInStrictMode()).toBeTruthy();
      });

      it("returns true for superClass", function () {
        const program = getPath("class Test extends Super {}");
        const superClass = program.get("body.0.superClass");
        expect(superClass.isInStrictMode()).toBeTruthy();
      });

      it("returns true for method", function () {
        const program = getPath("class Test { test() {} }");
        const method = program.get("body.0.body.body.0");
        expect(method.isInStrictMode()).toBeTruthy();
      });
    });

    describe("structs", function () {
      const options = { sourceType: "script", plugins: ["structs"] };

      it("returns parent's strictness for struct", function () {
        const program = getPath("struct Test extends Super {}", options);
        expect(program.get("body.0").isInStrictMode()).toBeFalsy();
      });

      it("returns true inside struct", function () {
        const program = getPath(
          "struct Test extends Super { test() {} }",
          options,
        );
        expect(program.get("body.0.id").isInStrictMode()).toBeTruthy();
        expect(program.get("body.0.superClass").isInStrictMode()).toBeTruthy();
        expect(program.get("body.0.body.body.0").isInStrictMode()).toBeTruthy();
      });
    });

    describe("program", function () {
      describe("when script", function () {
        it("returns true when strict", function () {
          let program = getPath(`test;`);
          expect(program.isInStrictMode()).toBeFalsy();

          program = getPath(`"use strict";`);
          expect(program.isInStrictMode()).toBeTruthy();
        });
      });

      describe("when module", function () {
        it("returns true", function () {
          const program = getPath(`test;`, { sourceType: "module" });
          expect(program.isInStrictMode()).toBeTruthy();
        });
      });
    });

    describe("function", function () {
      it("returns parent's strictness for function", function () {
        let program = getPath("function test() {}");
        let fn = program.get("body.0");
        expect(fn.isInStrictMode()).toBeFalsy();

        program = getPath(`function test() {"use strict";}`);
        fn = program.get("body.0");
        expect(fn.isInStrictMode()).toBeFalsy();

        program = getPath(`"use strict"; function test() {}`);
        fn = program.get("body.0");
        expect(fn.isInStrictMode()).toBeTruthy();
      });

      it("returns function's strictness for id", function () {
        let program = getPath("function test(a) {}");
        let id = program.get("body.0.id");
        expect(id.isInStrictMode()).toBeFalsy();

        program = getPath(`function test(a) {"use strict";}`);
        id = program.get("body.0.id");
        expect(id.isInStrictMode()).toBeTruthy();
      });

      it("returns function's strictness for parameters", function () {
        let program = getPath("function test(a) {}");
        let param = program.get("body.0.params.0");
        expect(param.isInStrictMode()).toBeFalsy();

        program = getPath(`function test(a) {"use strict";}`);
        param = program.get("body.0.params.0");
        expect(param.isInStrictMode()).toBeTruthy();
      });
    });
  });

  describe("referencesImport", function () {
    it("accepts a string import name", function () {
      const program = getPath(
        `import { "dep" as a, "a b" as b, "default" as c } from "source"; a; b; c;`,
        { sourceType: "module" },
      );
      const ref = i => program.get(`body.${i}.expression`);
      expect(ref(1).referencesImport("source", "dep")).toBe(true);
      expect(ref(2).referencesImport("source", "a b")).toBe(true);
      expect(ref(3).referencesImport("source", "default")).toBe(true);
      expect(ref(1).referencesImport("source", "other")).toBe(false);
      expect(ref(1).referencesImport("other", "dep")).toBe(false);
    });

    it("accepts a default import", function () {
      const program = getPath(`import dep from "source"; dep;`, {
        sourceType: "module",
      });
      const reference = program.get("body.1.expression");
      expect(reference.referencesImport("source", "default")).toBe(true);
    });
    it("rejects a default import from the wrong module", function () {
      const program = getPath(`import dep from "wrong-source"; dep;`, {
        sourceType: "module",
      });
      const reference = program.get("body.1.expression");
      expect(reference.referencesImport("source", "default")).toBe(false);
    });
    it("rejects a named instead of default import", function () {
      const program = getPath(`import { dep } from "source"; dep;`, {
        sourceType: "module",
      });
      const reference = program.get("body.1.expression");
      expect(reference.referencesImport("source", "default")).toBe(false);
    });

    it("accepts a named import", function () {
      const program = getPath(`import { dep } from "source"; dep;`, {
        sourceType: "module",
      });
      const reference = program.get("body.1.expression");
      expect(reference.referencesImport("source", "dep")).toBe(true);
    });
    it("accepts an aliased named import", function () {
      const program = getPath(`import { dep as alias } from "source"; alias;`, {
        sourceType: "module",
      });
      const reference = program.get("body.1.expression");
      expect(reference.referencesImport("source", "dep")).toBe(true);
    });
    it("accepts a named import via a namespace import member expression", function () {
      const program = getPath(`import * as ns from "source"; ns.dep;`, {
        sourceType: "module",
      });
      const reference = program.get("body.1.expression");
      expect(reference.referencesImport("source", "dep")).toBe(true);
    });
    it("accepts a named import via a namespace import optional member expression", function () {
      const program = getPath(`import * as ns from "source"; ns?.dep;`, {
        sourceType: "module",
      });
      const reference = program.get("body.1.expression");
      expect(reference.referencesImport("source", "dep")).toBe(true);
    });
    it("accepts a named import via a namespace import computed member expression", function () {
      const program = getPath(`import * as ns from "source"; ns["😅"];`, {
        sourceType: "module",
      });
      const reference = program.get("body.1.expression");
      expect(reference.referencesImport("source", "😅")).toBe(true);
    });
    it("accepts a named import via a namespace import jsx member expression", function () {
      const program = getPath(`import * as ns from "source"; <ns.dep />;`, {
        sourceType: "module",
        plugins: ["jsx"],
      });
      const reference = program.get("body.1.expression.openingElement.name");
      expect(reference.referencesImport("source", "dep")).toBe(true);
    });
    it("rejects a named import from the wrong module", function () {
      const program = getPath(`import { dep } from "wrong-source"; dep;`, {
        sourceType: "module",
      });
      const reference = program.get("body.1.expression");
      expect(reference.referencesImport("source", "dep")).toBe(false);
    });
    it("rejects a default instead of named import", function () {
      const program = getPath(`import dep from "source"; dep;`, {
        sourceType: "module",
      });
      const reference = program.get("body.1.expression");
      expect(reference.referencesImport("source", "dep")).toBe(false);
    });
    it('rejects the "export called *" trick', function () {
      const program = getPath(`import * as ns from "source"; ns["*"].nested;`, {
        sourceType: "module",
      });
      const reference = program.get("body.1.expression");
      expect(reference.referencesImport("source", "nested")).toBe(false);
    });

    it("accepts a namespace import", function () {
      const program = getPath(`import * as dep from "source"; dep;`, {
        sourceType: "module",
      });
      const reference = program.get("body.1.expression");
      expect(reference.referencesImport("source", "*")).toBe(true);
    });
    it("rejects a namespace import from the wrong module", function () {
      const program = getPath(`import * as dep from "wrong-source"; dep;`, {
        sourceType: "module",
      });
      const reference = program.get("body.1.expression");
      expect(reference.referencesImport("source", "*")).toBe(false);
    });
    it("rejects a default instead of a namespace import", () => {
      const program = getPath(`import dep from "source"; dep;`, {
        sourceType: "module",
      });
      const reference = program.get("body.1.expression");
      expect(reference.referencesImport("source", "*")).toBe(false);
    });
    it("rejects a named import via a type-only namespace import member expression", () => {
      const program = getPath(
        `import type * as react from "react"; react.memo;`,
        { sourceType: "module", plugins: ["typescript"] },
      );
      const reference = program.get("body.1.expression");
      expect(reference.referencesImport("react", "memo")).toBe(false);
    });

    describe("filtered namespace", function () {
      const options = {
        sourceType: "module",
        plugins: ["namespaceImportFilter"],
      };

      it("rejects a filtered namespace import as a full namespace", function () {
        const program = getPath(
          `import { dep } as ns from "source"; ns;`,
          options,
        );
        const reference = program.get("body.1.expression");
        expect(reference.referencesImport("source", "*")).toBe(false);
      });
      it("accepts a filtered name via a member expression", function () {
        const program = getPath(
          `import { dep, "😅" } as ns from "source"; ns.dep; ns["😅"];`,
          options,
        );
        expect(
          program.get("body.1.expression").referencesImport("source", "dep"),
        ).toBe(true);
        expect(
          program.get("body.2.expression").referencesImport("source", "😅"),
        ).toBe(true);
      });
      it("rejects a name not in the filter via a member expression", function () {
        const program = getPath(
          `import { dep } as ns from "source"; ns.other;`,
          options,
        );
        const reference = program.get("body.1.expression");
        expect(reference.referencesImport("source", "other")).toBe(false);
      });
      it("rejects a filtered name from the wrong module", function () {
        const program = getPath(
          `import { dep } as ns from "wrong-source"; ns.dep;`,
          options,
        );
        const reference = program.get("body.1.expression");
        expect(reference.referencesImport("source", "dep")).toBe(false);
      });
      it("rejects a filtered name via a type-only import", function () {
        const program = getPath(
          `import type { memo } as react from "react"; react; react.memo;`,
          { ...options, plugins: ["typescript", "namespaceImportFilter"] },
        );
        expect(
          program.get("body.1.expression").referencesImport("react", "memo"),
        ).toBe(false);
        expect(
          program.get("body.2.expression").referencesImport("react", "memo"),
        ).toBe(false);
      });
      it("rejects a filtered namespace import as any of its exports", function () {
        const program = getPath(
          `import { memo, default, "*" } as ns from "source"; ns;`,
          options,
        );
        const reference = program.get("body.1.expression");
        expect(reference.referencesImport("source", "memo")).toBe(false);
        expect(reference.referencesImport("source", "default")).toBe(false);
        expect(reference.referencesImport("source", "*")).toBe(false);
      });
    });
  });

  describe("_guessExecutionStatusRelativeTo", function () {
    it("works with paths in function expressions", () => {
      const program = getPath(`
        a;
        f(() => b);
        c;
      `);
      const a = program.get("body.0.expression");
      const b = program.get("body.1.expression.arguments.0.body");
      const c = program.get("body.2.expression");

      expect(a._guessExecutionStatusRelativeTo(b)).toBe("before");
      expect(c._guessExecutionStatusRelativeTo(b)).toBe("unknown");
    });

    it.each([
      ["no option", {}],
      [
        "createParenthesizedExpressions",
        { createParenthesizedExpressions: true },
      ],
    ])("works with parenthesized calls of functions (%s)", (_, options) => {
      const program = getPath(
        `
        let x;
        (f)();
        function f() { x; }
      `,
        options,
      );
      const binding = program.scope.getBinding("x");
      const ref = program.get("body.2.body.body.0.expression");

      expect(binding.path._guessExecutionStatusRelativeTo(ref)).toBe("before");
    });
  });

  describe("resolve", function () {
    it.each([
      ["const a = 1; a", "1"],
      ["let a = 1; a = 2; a", "a"],
      ["import a from 'a'; a", "a"],
      ["const a = a; a", "a"],
      ["a", "a"],
      ["const a = (1: any); a", "1"],
      ["const o = { foo: 1 }; o.foo", "o.foo"],
    ])("%s resolves to %s", (code, expected) => {
      const path = getPath(code, { sourceType: "module", plugins: ["flow"] })
        .get("body")
        .at(-1)
        .get("expression");
      expect(path.resolve().toString()).toBe(expected);
    });

    it.each([
      ["const o = { foo: 1 }; o.foo", "1"],
      ["const o = { ...p, 'foo': 1 }; o['foo']", "1"],
      ["const o = { [foo]: 1 }; o.foo", "o.foo"],
      ["const o = { foo: 1 }; o.bar", "o.bar"],
      ["const o = { foo: 1 }; o[k]", "o[k]"],
      ["const a = [1, 2]; a[1]", "2"],
      ["const o = { 1: 1 }; o[1]", "1"],
      ["const o = { [`b`]: 1 }; o[`a`]", "o[`a`]"],
      ["const o = { [null]: 1 }; o[/x/]", "o[/x/]"],
      ["const a = [1, 2]; a[5]", "a[5]"],
    ])("%s resolves dangerously to %s", (code, expected) => {
      const path = getPath(code).get("body.1.expression");
      expect(path.resolve(true).toString()).toBe(expected);
    });
  });
});
