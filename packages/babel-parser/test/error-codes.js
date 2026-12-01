import { parse } from "../lib/index.js";

describe("error codes", function () {
  it("raises an error with BABEL_PARSER_SOURCETYPE_MODULE_REQUIRED and reasonCode", function () {
    const code = `import "foo"`;
    const { errors } = parse(code, {
      errorRecovery: true,
      sourceType: "script",
    });
    const error = errors[0];
    expect(error.code).toBe("BABEL_PARSER_SOURCETYPE_MODULE_REQUIRED");
    expect(error.reasonCode).toBe("ImportOutsideModule");
  });
  it("raises an error with BABEL_PARSER_SYNTAX_ERROR and reasonCode", function () {
    const code = `a b`;
    const { errors } = parse(code, { errorRecovery: true });
    const error = errors[0];
    expect(error.code).toBe("BABEL_PARSER_SYNTAX_ERROR");
    expect(error.reasonCode).toBe("MissingSemicolon");
  });
  it("consistent reasonCode between Flow and TypeScript in Babel 8", () => {
    const code = `function f([]?) {}`;
    const {
      errors: [tsError],
    } = parse(code, {
      errorRecovery: true,
      plugins: ["typescript"],
    });
    const {
      errors: [flowError],
    } = parse(code, {
      errorRecovery: true,
      plugins: ["flow"],
    });
    expect(flowError.reasonCode).toBe(tsError.reasonCode);
    expect(flowError.message).toBe(tsError.message);
  });
  it("resolves a forward export of a private alias only inside its global augmentation", () => {
    const code = `export { F as Outside };
      declare global {
        namespace N {
          namespace Inner {
            export { F as Inside, Formatter };
            import Formatter = Intl.NumberFormat;
          }
        }
        import F = Intl.Collator;
      }`;
    const { errors } = parse(code, {
      errorRecovery: true,
      plugins: ["typescript"],
      sourceType: "module",
    });
    expect(errors.map(({ reasonCode, pos }) => [reasonCode, pos])).toEqual([
      ["ModuleExportUndefined", code.indexOf("F as Outside")],
    ]);
  });
  it("shares exported global aliases across ambient modules in the same file", () => {
    const code = `declare module "first" { export { Formatter }; }
      declare module "second" {
        global { export import Formatter = Intl.NumberFormat; }
      }
      declare module "third" {
        global { export import Formatter = Intl.NumberFormat; }
      }`;
    const { errors } = parse(code, {
      errorRecovery: true,
      plugins: ["typescript"],
      sourceType: "module",
    });
    expect(errors.map(({ reasonCode, pos }) => [reasonCode, pos])).toEqual([
      ["VarRedeclaration", code.lastIndexOf("Formatter")],
    ]);
  });
  it("Use correct spelling in Babel 8", function () {
    const code = `
interface Foo {
  get foo<T>(): string;
  set bar<T>(v);
}
`;
    const { errors } = parse(code, {
      errorRecovery: true,
      plugins: ["typescript"],
    });
    const error = errors[0];
    expect(error.code).toBe("BABEL_PARSER_SYNTAX_ERROR");
    expect(error.reasonCode).toBe("AccessorCannotHaveTypeParameters");
  });
});
