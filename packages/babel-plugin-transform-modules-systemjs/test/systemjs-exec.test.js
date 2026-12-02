import { readFileSync } from "node:fs";
import {
  runCodeInTestContext,
  createTestContext,
} from "@babel/helper-transform-fixture-test-runner";

describe("systemjs exec", function () {
  it("keeps explicit exports when a star dependency updates", function () {
    const filename = new URL(
      "./fixtures/systemjs/export-star-explicit-precedence/output.mjs",
      import.meta.url,
    );
    const context = createTestContext();
    const exports = Object.create(null);
    let declaration;
    context.System = {
      register(_, declare) {
        declaration = declare((name, value) => {
          if (typeof name === "string") exports[name] = value;
          else Object.assign(exports, name);
          return value;
        });
      },
    };
    runCodeInTestContext(readFileSync(filename, "utf8"), { filename }, context);

    const [star, named] = declaration.setters;
    const source = { x: 1 };
    const collisions = {
      a: 0,
      fn: 0,
      direct: 0,
      ns: 0,
      ["__proto__"]: 0,
      "quoted-name": 0,
    };
    named(source);
    star({ ...collisions, x: "star", b: 1, toString: 1 });
    declaration.execute();
    star({ ...collisions, x: "star", b: 2, toString: 2 });

    expect(exports.a).toBe("local");
    expect(typeof exports.fn).toBe("function");
    expect(exports.direct).toBe(1);
    expect(exports.x).toBe("star");
    expect(exports.ns).toBe(source);
    expect(exports.__proto__).toBe(42);
    expect(exports["quoted-name"]).toBe(42);
    expect(exports.b).toBe(2);
    expect(exports.toString).toBe(2);
  });

  // https://github.com/babel/babel/issues/16219
  it("should requeue helpers", function () {
    const filename = new URL(
      "./fixtures/preset-env/requeue-helpers/output.js",
      import.meta.url,
    );
    const content = readFileSync(filename, "utf8");

    let res;

    const context = createTestContext();
    context.System = {
      register: function (_, module) {
        res = module().execute();
      },
    };

    runCodeInTestContext(content, { filename }, context);

    expect(res).toBe("ok");
  });
});
