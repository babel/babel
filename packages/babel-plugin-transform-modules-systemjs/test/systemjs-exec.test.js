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
