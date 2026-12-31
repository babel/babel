import * as t from "../lib/index.js";

describe("asserts", () => {
  let warn;

  beforeEach(() => {
    // Some of the asserts are deprecated
    warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    warn.mockRestore();
  });

  Object.keys(t).forEach(k => {
    if (k.startsWith("assert") && k !== "assertNode") {
      const nodeType = k.replace("assert", "");

      it(`${nodeType} on unknown AST type should throw`, () => {
        expect(() => {
          t[k]({ type: "FlavorTownDeclaration" }, {});
        }).toThrow(
          `Expected type "${nodeType}" with option {}, but instead got "FlavorTownDeclaration".`,
        );
      });
    }
  });
});
