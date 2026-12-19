import getFixtures from "../lib/index.js";
import path from "node:path";
import { fileURLToPath } from "node:url";

const fixturesUrl = new URL("./fixtures/options-loading/", import.meta.url);

function getOptions(name) {
  const [suite] = getFixtures(new URL(`${name}/`, fixturesUrl));
  return suite.tests[0].options;
}

describe("options loading", () => {
  it.each([
    ["root-esm", "setArrayLength"],
    ["suite-esm", "constantReexports"],
    ["task-esm", "noDocumentAll"],
  ])("loads default-exported ESM options at %s", (name, assumption) => {
    expect(getOptions(name)).toMatchObject({
      assumptions: { [assumption]: true },
    });
  });

  it.each(["root-cjs", "suite-cjs", "task-cjs"])(
    "preserves CommonJS options with a default key at %s",
    name => {
      expect(getOptions(name)).toMatchObject({
        comments: false,
        default: name,
      });
    },
  );

  it.each([
    "root-esm-named-only",
    "suite-esm-named-only",
    "task-esm-named-only",
  ])("preserves named-only ESM options at %s", name => {
    expect(getOptions(name)).toMatchObject({
      assumptions: { noDocumentAll: true },
    });
  });

  it("preserves named-only ESM plugins", () => {
    expect(getOptions("root-esm-named-only").plugins).toHaveLength(1);
  });
});

describe("task files", () => {
  const fixturesUrl = new URL("./fixtures/task-files", import.meta.url);
  const suiteLoc = fileURLToPath(fixturesUrl) + "/suite";
  const [suite] = getFixtures(fixturesUrl);
  const [inputOnly, withOutput] = suite.tests;

  it("reads the files that are in the task directory", () => {
    expect(withOutput.actual).toEqual({
      loc: path.join(suiteLoc, "with-output", "input.js"),
      code: "input;",
      filename: "suite/with-output/input.js",
    });
    expect(withOutput.expect).toEqual({
      loc: path.join(suiteLoc, "with-output", "output.js"),
      code: "output;",
      filename: "suite/with-output/output.js",
    });
  });

  it("uses the default location and empty code for missing files", () => {
    expect(inputOnly.actual.code).toBe("input;");
    expect(inputOnly.expect).toEqual({
      loc: `${suiteLoc}/input-only/output.js`,
      code: "",
      filename: "suite/input-only/output.js",
    });
    expect(inputOnly.exec).toEqual({
      loc: `${suiteLoc}/input-only/exec.js`,
      code: "",
      filename: undefined,
    });
    expect(inputOnly.stdout).toEqual({
      loc: `${suiteLoc}/input-only/stdout.txt`,
      code: "",
      filename: undefined,
    });
    expect(inputOnly.sourceMapFile).toEqual({
      loc: undefined,
      code: "",
      filename: undefined,
    });
  });
});
