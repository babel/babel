import { parseSync, transformSync, traverse } from "@babel/core";
import transformBlockScoping from "../lib/index.js";

// Transforms `code`, and counts the walks that look for block-level functions
// named like a declaration transformed to `var`.
function transformAndCountSearches(code) {
  let pathPrototype;
  traverse(parseSync("x", { configFile: false, babelrc: false }), {
    Program(path) {
      pathPrototype = Object.getPrototypeOf(path);
    },
  });
  const traverseSpy = jest.spyOn(pathPrototype, "traverse");
  try {
    const output = transformSync(code, {
      configFile: false,
      babelrc: false,
      plugins: [transformBlockScoping],
    }).code;
    const searches = traverseSpy.mock.calls.filter(([, state]) =>
      Array.isArray(state?.names),
    ).length;
    return { output, searches };
  } finally {
    traverseSpy.mockRestore();
  }
}

describe("search for conflicting block-level functions", () => {
  it("is skipped for names that no function or class declares", () => {
    const declarations = Array.from(
      { length: 30 },
      (_, i) => `const c${i} = props.p${i}; let l${i} = c${i};`,
    ).join("\n");
    const { searches } = transformAndCountSearches(
      `function Component(props) {\n${declarations}\nreturn 1;\n}`,
    );
    expect(searches).toBe(0);
  });

  it("still runs for a name that a function declares", () => {
    const { output, searches } = transformAndCountSearches(`
      function f(x) {
        let a = 1;
        const b = 2;
        if (x) {
          function a() {}
        }
        return a + b;
      }
    `);
    expect(searches).toBe(1);
    expect(output).toMatchInlineSnapshot(`
      "function f(x) {
        var a = 1;
        var b = 2;
        if (x) {
          function _a() {}
        }
        return a + b;
      }"
    `);
  });
});
