import * as babel from "@babel/core";
import transformUnicodeEscapes from "../lib/index.js";

describe("generatorOpts.jsescOption", () => {
  it("should not be mutated", () => {
    const jsescOption = Object.freeze({ quotes: "single" });
    const { code } = babel.transformSync(`({ \\u{10400}: 1 })`, {
      configFile: false,
      babelrc: false,
      plugins: [transformUnicodeEscapes],
      generatorOpts: { jsescOption },
    });
    expect(code).toBe("({\n  '\\uD801\\uDC00': 1\n});");
    expect(jsescOption).toEqual({ quotes: "single" });
  });
});
