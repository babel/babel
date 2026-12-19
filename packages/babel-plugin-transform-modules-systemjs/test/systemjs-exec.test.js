import { readFileSync } from "node:fs";
import {
  runCodeInTestContext,
  createTestContext,
} from "@babel/helper-transform-fixture-test-runner";

describe("systemjs exec", function () {
  function declareReexports(fixture, publish) {
    const filename = new URL(
      `./fixtures/systemjs/${fixture}/output.mjs`,
      import.meta.url,
    );
    const context = createTestContext();
    let declaration;
    context.System = {
      register(_, declare) {
        declaration = declare(publish);
      },
    };
    runCodeInTestContext(readFileSync(filename, "utf8"), { filename }, context);
    return declaration;
  }

  it("forwards re-exported imports when their dependency changes", function () {
    const calls = [];
    const {
      setters: [source],
      execute,
    } = declareReexports("reexport-import", (...args) => calls.push(args));
    let reads = 0;
    const dep = {
      default: "a",
      get count() {
        return ++reads;
      },
      other: 3,
    };
    source(dep);
    execute();
    Object.assign(dep, { default: "b", other: 4 });
    source(dep);
    expect(reads).toBe(2);
    expect(calls).toEqual([
      [{ initial: "a", before: 1, after: 1, ns: dep, direct: 3 }],
      ["default", 1],
      [{ initial: "b", before: 2, after: 2, ns: dep, direct: 4 }],
    ]);
  });

  it("publishes a source's explicit and star bindings together", function () {
    const packets = [];
    const {
      setters: [source],
    } = declareReexports("reexport-import-default", packet => {
      packets.push({ ...packet });
    });
    source({ value: 1, other: 1 });
    source({ value: 2, other: 2 });
    expect(packets).toEqual([
      { value: 1, default: 1, other: 1 },
      { value: 2, default: 2, other: 2 },
    ]);
  });

  it("keeps explicit exports when a star dependency updates", function () {
    const exports = Object.create(null);
    const {
      setters: [star, named],
      execute,
    } = declareReexports("export-star-explicit-precedence", (name, value) => {
      if (typeof name === "string") exports[name] = value;
      else Object.assign(exports, name);
      return value;
    });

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
    star({ ...collisions, x: "star", b: 1, count: 1, toString: 1 });
    execute();
    expect(exports.count).toBe(1);
    star({ ...collisions, x: "star", b: 2, count: 2, toString: 2 });

    expect(exports.a).toBe("local");
    expect(typeof exports.fn).toBe("function");
    expect(exports.direct).toBe(1);
    expect(exports.x).toBe("star");
    expect(exports.ns).toBe(source);
    expect(exports.__proto__).toBe(42);
    expect(exports["quoted-name"]).toBe(42);
    expect(exports.count).toBe(2);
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
