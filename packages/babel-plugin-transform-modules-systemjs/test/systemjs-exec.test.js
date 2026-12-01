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

  it("keeps explicit re-exported imports live alongside star exports", function () {
    const exports = Object.create(null);
    const {
      setters: [source, star],
      execute,
    } = declareReexports("reexport-import", (name, value) => {
      if (typeof name === "string") exports[name] = value;
      else Object.assign(exports, name);
      return value;
    });
    source({ default: "a", count: 1 });
    star({ after: 9, before: 8, direct: 9, extra: 7 });
    source({ default: "a", count: 1 });
    execute();
    expect(exports).toEqual({
      before: 1,
      after: 1,
      direct: 1,
      initial: "a",
      default: 1,
      extra: 7,
    });
    source({ default: "b", count: 2 });
    star({ after: 99, before: 88, direct: 99, extra: 77 });
    expect(exports).toEqual({
      before: 2,
      after: 2,
      direct: 2,
      initial: "b",
      default: 1,
      extra: 77,
    });
  });

  it("publishes only initialized, changed imports during reentrant notifications", function () {
    const namespace = { unrelated: 0 };
    const packets = [];
    const {
      setters: [source],
    } = declareReexports("reexport-import", (name, value) => {
      packets.push(typeof name === "string" ? { [name]: value } : { ...name });
      // An importer can notify this setter before the export call returns.
      if (packets.length > 10) throw new Error("repeated export");
      source(namespace);
    });
    source(namespace);
    for (const value of [undefined, NaN, NaN, 0, -0, -0]) {
      namespace.count = value;
      source(namespace);
    }
    expect(packets).toEqual(
      [undefined, NaN, 0, -0].map(value => ({
        before: value,
        after: value,
        direct: value,
      })),
    );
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
