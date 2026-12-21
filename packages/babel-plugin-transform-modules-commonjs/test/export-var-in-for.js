import * as babel from "@babel/core";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import path from "node:path";

import transformCommonJS from "../lib/index.js";

const cwd = path.dirname(fileURLToPath(import.meta.url));

describe("hoisting exported var declarations from for-init", () => {
  test("hoists var when only other declaration is TypeScript ambient declare var", () => {
    const { code } = babel.transformSync(
      `export { a }; declare var a: number; for (var { a } = { a: 7 }; false; ) {}`,
      {
        cwd,
        parserOpts: { plugins: ["typescript"] },
        plugins: [transformCommonJS],
      },
    );

    expect(code).toMatch(/\bvar a;/);
  });

  test("hoists var when only other declaration is TypeScript ambient declare function", () => {
    const { code } = babel.transformSync(
      `export { a }; declare function a(): void; for (var { a } = { a: 7 }; false; ) {}`,
      {
        cwd,
        parserOpts: { plugins: ["typescript"] },
        plugins: [transformCommonJS],
      },
    );

    expect(code).toMatch(/\bvar a;/);
  });

  test("hoists var when another var declaration was detached by an earlier plugin", () => {
    const removeDeadIf = () => ({
      visitor: {
        IfStatement(p) {
          if (p.node.test.type === "BooleanLiteral" && !p.node.test.value) {
            p.remove();
          }
        },
      },
    });

    const { code } = babel.transformSync(
      `export { a }; for (var { a } = { a: 7 }; false; ) {} if (false) { var a = 1; }`,
      {
        cwd,
        plugins: [removeDeadIf, transformCommonJS],
      },
    );

    expect(code).toMatch(/\bvar a;/);

    const context = { exports: {} };
    vm.runInNewContext(code, context);
    expect(context.exports.a).toBe(7);
  });

  test("hoists var when an ancestor of another var declaration was replaced by an earlier plugin", () => {
    const replaceDeadIf = ({ types: t }) => ({
      visitor: {
        IfStatement(p) {
          if (p.node.test.type === "BooleanLiteral" && !p.node.test.value) {
            p.replaceWith(t.emptyStatement());
          }
        },
      },
    });

    const { code } = babel.transformSync(
      `export { a }; for (var { a } = { a: 7 }; false; ) {} if (false) { var a = 1; }`,
      {
        cwd,
        plugins: [replaceDeadIf, transformCommonJS],
      },
    );

    expect(code).toMatch(/\bvar a;/);

    const context = { exports: {} };
    vm.runInNewContext(code, context);
    expect(context.exports.a).toBe(7);
  });

  test("does not hoist duplicate var when an unwrapped exported var remains attached", () => {
    const { code } = babel.transformSync(
      `export var a = 1; for (var { a } = { a: 7 }; false; ) {}`,
      {
        cwd,
        plugins: [transformCommonJS],
      },
    );
    expect(code).not.toMatch(/\bvar a;/);
  });
});
