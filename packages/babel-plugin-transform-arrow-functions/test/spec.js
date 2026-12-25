import { transformSync } from "@babel/core";
import plugin from "../lib/index.js";

function transform(options, assumptions) {
  // `spec` is deprecated
  const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  try {
    return transformSync("let a = () => 1;", {
      configFile: false,
      babelrc: false,
      assumptions,
      plugins: [[plugin, options]],
    }).code;
  } finally {
    warn.mockRestore();
  }
}

describe("spec", () => {
  const checked = transform({}, { noNewArrows: false });
  const unchecked = transform({}, { noNewArrows: true });

  it("input exercises noNewArrows", () => {
    expect(checked).toContain("newArrowCheck");
    expect(unchecked).not.toContain("newArrowCheck");
  });

  it("true is equivalent to noNewArrows: false", () => {
    expect(transform({ spec: true }, {})).toBe(checked);
  });

  it("false is equivalent to noNewArrows: true", () => {
    expect(transform({ spec: false }, {})).toBe(unchecked);
  });

  it("is overridden by noNewArrows", () => {
    expect(transform({ spec: true }, { noNewArrows: true })).toBe(unchecked);
    expect(transform({ spec: false }, { noNewArrows: false })).toBe(checked);
  });
});
