import _getFixtures from "../lib/index.js";
import path from "node:path";
import { fileURLToPath } from "node:url";

const getFixtures = _getFixtures.default || _getFixtures;

describe("task files", () => {
  const fixturesLoc = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    "fixtures/task-files",
  );
  const suiteLoc = fixturesLoc + "/suite";
  const [suite] = getFixtures(fixturesLoc);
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
