import { createTestContext, runCodeInTestContext } from "../lib/index.js";
import { fileURLToPath } from "node:url";

const filename = fileURLToPath(import.meta.url);

describe("helper-transform-fixture-test-runner", function () {
  it("should not execute code in Node's global context", function () {
    try {
      global.foo = "outer";
      runCodeInTestContext(
        `
          expect(global.foo).toBeUndefined();
          global.foo = "inner";
        `,
        {
          filename: `${filename}.fake1`,
        },
      );

      expect(global.foo).toBe("outer");
      runCodeInTestContext(
        `
          expect(global.foo).toBe("inner");
        `,
        {
          filename: `${filename}.fake2`,
        },
      );
    } finally {
      delete global.foo;
      runCodeInTestContext(
        `
          delete global.foo;
        `,
        {
          filename: `${filename}.fake3`,
        },
      );
    }
  });

  it("should print correct trace position when error is thrown in the first line", () => {
    const opts = {
      filename: `${filename}.fake4`,
    };
    let err;
    try {
      runCodeInTestContext(`throw new Error()`, opts);
    } catch (error) {
      err = error;
    }
    expect(err.stack).toContain(opts.filename + ":1:7");
  });

  it("should evaluate a required module once in every context", () => {
    const opts = { filename: `${filename}.fake6` };
    const code = `
      const counter = require("./fixtures/module-cache/counter.js");
      expect(require("./fixtures/module-cache/counter.js")).toBe(counter);
      expect(require.resolve("./fixtures/module-cache/counter.js")).toMatch(
        /module-cache[\\\\/]counter\\.js$/
      );
      expect(global.evaluations).toBe(1);
      expect(counter.seen).toBeUndefined();
      counter.seen = true;
    `;

    // The second context reuses the compiled script of the first one, but
    // it must not share its module instance.
    runCodeInTestContext(code, opts, createTestContext());
    runCodeInTestContext(code, opts, createTestContext());
  });

  it("should resolve a relative filename against the working directory", () => {
    const oldCwd = process.cwd();
    try {
      for (const dir of ["a", "b"]) {
        process.chdir(
          fileURLToPath(
            new URL(`fixtures/relative-basedir/${dir}`, import.meta.url),
          ),
        );
        runCodeInTestContext(
          `expect(require("./dep.js")).toBe(${JSON.stringify(dir)});`,
          { filename: "exec.js" },
        );
      }
    } finally {
      process.chdir(oldCwd);
    }
  });

  it("should stop when infinite loop", () => {
    expect(() => {
      runCodeInTestContext(`while (true) {}`, {
        filename: `${filename}.fake5`,
        timeout: 500,
      });
    }).toThrow("Script execution timed out");
  });
});
