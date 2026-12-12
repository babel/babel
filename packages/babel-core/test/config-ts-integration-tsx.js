import { createRequire } from "node:module";
import { loadPartialConfigSync } from "../lib/index.js";
import path from "node:path";
import { isLessThan } from "verkit";

const require = createRequire(import.meta.url);

// We skip older versions of node testing for two reasons.
// 1. tsx and ts don't support the old version of node.
// 2. In the old version of node, jest has been registered in `require.extensions`, which will cause babel to disable the transforming as expected.
const shouldSkip = isLessThan(process.version, "18.0.0");

(shouldSkip ? describe : describe.skip)(
  "@babel/core config with ts [dummy]",
  () => {
    it("dummy", () => {
      expect(1).toBe(1);
    });
  },
);

// The integration tests should not be mixed with other tests because the `unregister` function
// will affect node's built-in ts support.
(shouldSkip ? describe.skip : describe)(
  "@babel/core config tsx integration",
  () => {
    let unregister;
    beforeAll(() => {
      let tsx;
      try {
        // A persistent esbuild service can keep other tests' output pipes open on Windows.
        process.env.ESBUILD_WORKER_THREADS = "0";
        // tsx/cjs/api is a defined sub-export
        // eslint-disable-next-line import/extensions
        tsx = require("tsx/cjs/api");
      } finally {
        delete process.env.ESBUILD_WORKER_THREADS;
      }
      // Provide a dummy tsconfig.json to avoid tsx resolving @babel/* from the `src` directory, where
      // undeclared globals such as the PACKAGE_JSON macro will break
      process.env.TSX_TSCONFIG_PATH = path.join(
        import.meta.dirname,
        "fixtures/config-ts/simple-cts-with-tsx/tsconfig.json",
      );
      unregister = tsx.register();
    });
    afterAll(() => {
      unregister();
      delete process.env.TSX_TSCONFIG_PATH;
    });

    it("should work with tsx", () => {
      require(
        path.join(
          import.meta.dirname,
          "fixtures/config-ts/simple-cts-with-tsx/babel.config.cts",
        ),
      );

      const config = loadPartialConfigSync({
        configFile: path.join(
          import.meta.dirname,
          "fixtures/config-ts/simple-cts-with-tsx/babel.config.cts",
        ),
      });

      expect(config.options.targets).toMatchInlineSnapshot(`
        {
          "node": "12.0.0",
        }
      `);

      expect(config.options.sourceRoot).toMatchInlineSnapshot(`"/a/b"`);
    });
  },
);
