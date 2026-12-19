import { declare } from "../lib/index.js";

describe("declare", () => {
  const getApi = declare(api => ({ api }));

  it("passes the API and empty options through", () => {
    const api = { version: "8.0.0", assertVersion() {} };
    const builder = jest.fn(() => ({}));
    declare(builder)(api, undefined, "/dir");
    expect(builder).toHaveBeenCalledWith(api, {}, "/dir");
  });

  describe("polyfills assertVersion for old @babel/core versions", () => {
    it.each([
      ["7.0.0-beta.40", 7, `Requires Babel "^7.0.0-beta.41"`],
      ["6.26.0", 7, `Requires Babel "^7.0.0-0", but was loaded with "6.26.0".`],
      ["6.26.0", "^8.0.0", `Requires Babel "^8.0.0"`],
      ["6.26.0", 7.5, "Expected string or integer value."],
      ["6.26.0", null, "Expected string or integer value."],
    ])("%s, assertVersion(%j)", (version, range, message) => {
      const { api } = getApi({ version });
      expect(() => api.assertVersion(range)).toThrow(message);
    });

    it("throws a BABEL_VERSION_UNSUPPORTED error", () => {
      const { api } = getApi({ version: "6.26.0" });
      expect(() => api.assertVersion(7)).toThrow(
        expect.objectContaining({
          code: "BABEL_VERSION_UNSUPPORTED",
          version: "6.26.0",
          range: "^7.0.0-0",
        }),
      );
    });

    it("copies the API from its prototype in early Babel 7 betas", () => {
      const babel = { version: "7.0.0-beta.40", transform() {} };
      Object.assign(babel, { template: {}, types: {} });
      const { api } = getApi(Object.create(babel));
      expect(api).toEqual({ ...babel, assertVersion: expect.any(Function) });

      const { api: apiWithoutTypes } = getApi(
        Object.create({ version: "7.0.0-beta.40", transform() {} }),
      );
      expect(apiWithoutTypes).toEqual({ assertVersion: expect.any(Function) });
    });
  });
});
