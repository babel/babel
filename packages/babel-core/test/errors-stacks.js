import * as babel from "../lib/index.js";

import { commonJS } from "$repo-utils";
import path from "node:path";
import { spawnSync } from "node:child_process";

const { __dirname } = commonJS(import.meta.url);

const replaceAll = "".replaceAll
  ? Function.call.bind("".replaceAll)
  : (str, find, replace) => str.split(find).join(replace);

function expectError(run) {
  try {
    run();
  } catch (e) {
    let { stack } = e;
    // Normalize windows paths
    stack = stack.replace(/\\/g, "/");
    // Remove absolute URLs
    stack = replaceAll(stack, process.cwd().replace(/\\/g, "/"), "<CWD>");
    stack = stack.replace(/file:\/\/\/?<CWD>/g, "<CWD>");
    // The bottom synchronous frame depends on how Node.js drained the microtask
    // queue that resumed the test runner: it is `processTicksAndRejections`
    // only when a `process.nextTick` callback was pending at that moment (e.g.
    // a child process spawned by a previous test file in the same worker has
    // just exited), so it is not stable.
    stack = stack.replace(
      /\n\s*at (?:process\.)?processTicksAndRejections \((?:node:)?internal\/process\/task_queues[^\n]+/g,
      "",
    );
    // Remove the version and hash that the pnpm linker adds to package paths
    stack = stack.replace(
      /node_modules\/\.store\/(.+?)-(?:npm|virtual)-[^/]+\/package\//g,
      "node_modules/$1/",
    );
    // Remove jest-related stack frames.
    // The `at async Promise.all` frame comes from inside jest-light-runner and is only
    // visible when using --run-in-band, comes from inside jest but doesn't have an
    // associated file path.
    stack = stack.replace(
      /(?:\n\s*at (?:[^\n]+?node_modules\/(?:@?jest|tinypool|piscina)|async Promise\.all)[^\n]+)+/g,
      "\n    at ... internal jest frames ...",
    );
    // Remove node internal frames, since they change by version
    stack = stack.replace(
      /(?:\n\s*at ((?:async )?[\w.]+)? ?\((?:node:)?(internal|diagnostics_channel)[^\n]+)+/g,
      "\n    at $1 (... internal node frames ...)",
    );
    // V8 omits the generator function name from `<fn>.next` frames when the
    // caller has been optimized (e.g. after other tests warmed up @babel/core
    // in the same worker), so the name depends on JIT state.
    // See https://issues.chromium.org/issues/579500653.
    // TODO: Remove this once that V8 issue is fixed.
    stack = stack.replace(
      /\bat [\w$]+\.next \(<anonymous>\)/g,
      "at next (<anonymous>)",
    );
    // Replace line/column numbers, since they are affected by how
    // the code is compiled. The first optional ?\d+ is added by Jest.
    stack = stack.replace(/(?:\?\d+)?:\d+:\d+(\)?)$/gm, ":_:_$1");
    // Replace babel-core internal paths, since they are affected by the bundler
    // Development mode (babel-cli): <CWD>/packages/babel-core/lib/parse.js
    // Production mode (rollup): <CWD>/packages/babel-core/lib/index-shared.js
    stack = stack.replaceAll(
      /<CWD>\/packages\/babel-core\/lib\/[^:]+/g,
      "<BABEL_CORE_LIB_SOME_FILE>",
    );

    // expectError is a customized expect wrapper
    // eslint-disable-next-line jest/valid-expect
    return expect(stack);
  }
  throw new Error("It should have thrown an error.");
}

const fixture = name => path.join(__dirname, "fixtures/errors", name);

describe("@babel/core errors", function () {
  it("error inside config function", function () {
    expectError(() => {
      babel.parseSync("foo;", {
        root: fixture("error-config-function"),
      });
    }).toMatchInlineSnapshot(`
      "Error: Error inside config!
          at myConfig (<CWD>/packages/babel-core/test/fixtures/errors/error-config-function/babel.config.js:_:_)
          at Module.parseSync (<BABEL_CORE_LIB_SOME_FILE>:_:_)
          at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
          at expectError (<CWD>/packages/babel-core/test/errors-stacks.js:_:_)
          at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
          at ... internal jest frames ..."
    `);
  });

  it("error inside config function with more frames", function () {
    expectError(() => {
      babel.parseSync("foo;", {
        root: fixture("error-config-function-more-frames"),
      });
    }).toMatchInlineSnapshot(`
      "Error: Error inside config!
          at f (<CWD>/packages/babel-core/test/fixtures/errors/error-config-function-more-frames/babel.config.js:_:_)
          at g (<CWD>/packages/babel-core/test/fixtures/errors/error-config-function-more-frames/babel.config.js:_:_)
          at myConfig (<CWD>/packages/babel-core/test/fixtures/errors/error-config-function-more-frames/babel.config.js:_:_)
          at Module.parseSync (<BABEL_CORE_LIB_SOME_FILE>:_:_)
          at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
          at expectError (<CWD>/packages/babel-core/test/errors-stacks.js:_:_)
          at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
          at ... internal jest frames ..."
    `);
  });

  it("error inside config file", function () {
    expectError(() => {
      babel.parseSync("foo;", {
        root: fixture("error-config-file"),
      });
    }).toMatchInlineSnapshot(`
      "Error: Error inside config!
          at Object.<anonymous> (<CWD>/packages/babel-core/test/fixtures/errors/error-config-file/babel.config.js:_:_)
          at require (... internal node frames ...)
          at Module.parseSync (<BABEL_CORE_LIB_SOME_FILE>:_:_)
          at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
          at expectError (<CWD>/packages/babel-core/test/errors-stacks.js:_:_)"
    `);
  });

  it("error inside config file with more frames", function () {
    expectError(() => {
      babel.parseSync("foo;", {
        root: fixture("error-config-file-more-frames"),
      });
    }).toMatchInlineSnapshot(`
      "Error: Error inside config!
          at f (<CWD>/packages/babel-core/test/fixtures/errors/error-config-file-more-frames/babel.config.js:_:_)
          at g (<CWD>/packages/babel-core/test/fixtures/errors/error-config-file-more-frames/babel.config.js:_:_)
          at Object.<anonymous> (<CWD>/packages/babel-core/test/fixtures/errors/error-config-file-more-frames/babel.config.js:_:_)
          at require (... internal node frames ...)
          at Module.parseSync (<BABEL_CORE_LIB_SOME_FILE>:_:_)"
    `);
  });

  it("invalid JSON config file", function () {
    expectError(() => {
      babel.parseSync("foo;", {
        root: fixture("invalid-json"),
      });
    }).toMatchInlineSnapshot(`
      "Error: Error while parsing config - JSON5: invalid character '}' at 3:1
          at <CWD>/packages/babel-core/test/fixtures/errors/invalid-json/babel.config.json
          at Module.parseSync (<BABEL_CORE_LIB_SOME_FILE>:_:_)
          at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
          at expectError (<CWD>/packages/babel-core/test/errors-stacks.js:_:_)
          at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
          at ... internal jest frames ..."
    `);
  });

  it("use 'exclude' without filename", function () {
    expectError(() => {
      babel.parseSync("foo;", {
        root: fixture("use-exclude"),
      });
    }).toMatchInlineSnapshot(`
      "Error: Configuration contains string/RegExp pattern, but no filename was passed to Babel
          at <CWD>/packages/babel-core/test/fixtures/errors/use-exclude/babel.config.js
          at Module.parseSync (<BABEL_CORE_LIB_SOME_FILE>:_:_)
          at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
          at expectError (<CWD>/packages/babel-core/test/errors-stacks.js:_:_)
          at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
          at ... internal jest frames ..."
    `);
  });

  it("use 'exclude' without filename in programmatic options", function () {
    expectError(() => {
      babel.parseSync("foo;", {
        configFile: false,
        exclude: /node_modules/,
      });
    }).toMatchInlineSnapshot(`
      "Error: Configuration contains string/RegExp pattern, but no filename was passed to Babel
          at Module.parseSync (<BABEL_CORE_LIB_SOME_FILE>:_:_)
          at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
          at expectError (<CWD>/packages/babel-core/test/errors-stacks.js:_:_)
          at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
          at ... internal jest frames ..."
    `);
  });

  it("use 'exclude' without filename in preset", function () {
    expectError(() => {
      babel.parseSync("foo;", {
        root: fixture("use-exclude-in-preset"),
      });
    }).toMatchInlineSnapshot(`
      "Error: [BABEL] unknown file: Preset /* your preset */ requires a filename to be set when babel is called directly,
      \`\`\`
      babel.transformSync(code, { filename: 'file.ts', presets: [/* your preset */] });
      \`\`\`
      See https://babeljs.io/docs/en/options#filename for more information.
          at Module.parseSync (<BABEL_CORE_LIB_SOME_FILE>:_:_)
          at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
          at expectError (<CWD>/packages/babel-core/test/errors-stacks.js:_:_)
          at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
          at ... internal jest frames ..."
    `);
  });

  it("invalid option", function () {
    expectError(() => {
      babel.parseSync("foo;", {
        root: fixture("invalid-option"),
      });
    }).toMatchInlineSnapshot(`
      "Error: .sourceType must be "module", "commonjs", "script", "unambiguous", or undefined
          at <CWD>/packages/babel-core/test/fixtures/errors/invalid-option/babel.config.json
          at Module.parseSync (<BABEL_CORE_LIB_SOME_FILE>:_:_)
          at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
          at expectError (<CWD>/packages/babel-core/test/errors-stacks.js:_:_)
          at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
          at ... internal jest frames ..."
    `);
  });

  it("invalid option in programmatic options", function () {
    expectError(() =>
      babel.parseSync("foo;", {
        root: fixture("valid"),
        sourceType: "foo",
      }),
    ).toMatchInlineSnapshot(`
      "Error: .sourceType must be "module", "commonjs", "script", "unambiguous", or undefined
          at Module.parseSync (<BABEL_CORE_LIB_SOME_FILE>:_:_)
          at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
          at expectError (<CWD>/packages/babel-core/test/errors-stacks.js:_:_)
          at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
          at ... internal jest frames ..."
    `);
  });

  it("internal errors have the full stack trace", function () {
    // Remove `Error.prepareStackTrace` because `source-map-support` used `Array.prototype.map`
    const { prepareStackTrace } = Error;
    try {
      Error.prepareStackTrace = null;
      expectError(() => {
        const { map } = Array.prototype;
        try {
          Array.prototype.map = () => {
            throw new Error("Internal error! This is a fake bug :)");
          };
          babel.parseSync("foo;", {
            root: fixture("valid"),
          });
        } finally {
          Array.prototype.map = map;
        }
      }).toMatchInlineSnapshot(`
        "Error: Internal error! This is a fake bug :)
            at Array.map (<CWD>/packages/babel-core/test/errors-stacks.js:_:_)
            at loadOneConfig (<BABEL_CORE_LIB_SOME_FILE>:_:_)
            at next (<anonymous>)
            at buildRootChain (<BABEL_CORE_LIB_SOME_FILE>:_:_)
            at next (<anonymous>)
            at loadPrivatePartialConfig (<BABEL_CORE_LIB_SOME_FILE>:_:_)
            at next (<anonymous>)
            at loadFullConfigImpl (<BABEL_CORE_LIB_SOME_FILE>:_:_)
            at next (<anonymous>)
            at parse (<BABEL_CORE_LIB_SOME_FILE>:_:_)
            at next (<anonymous>)
            at rewriteStackTrace (<BABEL_CORE_LIB_SOME_FILE>:_:_)
            at next (<anonymous>)
            at evaluateSync (<CWD>/node_modules/gensync/index.js:_:_)
            at sync (<CWD>/node_modules/gensync/index.js:_:_)
            at stopHiding - secret - don't use this - v1 [as sync] (<BABEL_CORE_LIB_SOME_FILE>:_:_)
            at Module.parseSync (<BABEL_CORE_LIB_SOME_FILE>:_:_)
            at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
            at expectError (<CWD>/packages/babel-core/test/errors-stacks.js:_:_)
            at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
            at ... internal jest frames ..."
      `);
    } finally {
      Error.prepareStackTrace = prepareStackTrace;
    }
  });

  it("should reset `Error.prepareStackTrace` after a synchronous failure", function () {
    const { prepareStackTrace } = Error;
    try {
      Error.prepareStackTrace = null;
      expect(() =>
        babel.parseSync("foo;", {
          root: fixture("invalid-json"),
        }),
      ).toThrow();
      expect(Error.prepareStackTrace).toBeNull();
    } finally {
      Error.prepareStackTrace = prepareStackTrace;
    }
  });

  it.each(["callback", "promise"])(
    "hides gensync frames after an asynchronous %s config load",
    async function (mode) {
      const options = { root: fixture("error-config-async") };
      const error = await (mode === "promise"
        ? babel.parseAsync("foo;", options).catch(err => err)
        : new Promise(resolve => {
            babel.parse("foo;", options, err => resolve(err));
          }));
      expect(error).toBeInstanceOf(Error);
      expectError(() => {
        throw error;
      }).toMatchInlineSnapshot(`
        "Error: Error inside async config!
            at myConfig (<CWD>/packages/babel-core/test/fixtures/errors/error-config-async/babel.config.mjs?import:_:_)"
      `);
    },
  );

  it.each([
    { mode: "callback", fails: false },
    { mode: "callback", fails: true },
    { mode: "promise", fails: true },
  ])(
    "restores stack settings after an asynchronous $mode call (fails: $fails)",
    async function ({ mode, fails }) {
      const { prepareStackTrace, stackTraceLimit } = Error;
      const { promise: paused, resolve: resume } = Promise.withResolvers();
      const { promise: entered, resolve: started } = Promise.withResolvers();
      let completionSettings;
      let pending;
      try {
        Error.prepareStackTrace = null;
        Error.stackTraceLimit = 10;
        const options = {
          configFile: false,
          babelrc: false,
          plugins: [
            () => ({
              async pre() {
                started();
                await paused;
                expect(Error.prepareStackTrace).toBeNull();
                expect(Error.stackTraceLimit).toBeGreaterThanOrEqual(50);
                if (fails) throw new Error("asynchronous plugin failure");
              },
            }),
          ],
        };
        pending =
          mode === "promise"
            ? babel.transformAsync("foo;", options)
            : new Promise((resolve, reject) => {
                babel.transform("foo;", options, (err, result) => {
                  completionSettings = [
                    Error.prepareStackTrace,
                    Error.stackTraceLimit,
                  ];
                  if (err) reject(err);
                  else resolve(result);
                });
              });
        await entered;
        expect(Error.prepareStackTrace).toBeNull();
        resume();
        const outcome = await pending.then(
          result => ({ result }),
          error => ({ error }),
        );
        const expectedMessage = expect.stringContaining(
          "asynchronous plugin failure",
        );
        expect(outcome.error?.message).toEqual(
          fails ? expectedMessage : undefined,
        );
        expect(outcome.result?.code).toBe(fails ? undefined : "foo;");
        expect(Error.prepareStackTrace).toBeNull();
        expect(Error.stackTraceLimit).toBe(10);
        expect(completionSettings).toEqual(
          mode === "callback" ? [null, 10] : undefined,
        );
      } finally {
        resume();
        await Promise.allSettled([pending]);
        Error.prepareStackTrace = prepareStackTrace;
        Error.stackTraceLimit = stackTraceLimit;
      }
    },
  );

  it("keeps stack rewriting active across nested calls", function () {
    const { prepareStackTrace, stackTraceLimit } = Error;
    try {
      Error.prepareStackTrace = null;
      Error.stackTraceLimit = 10;
      babel.transformSync("foo;", {
        configFile: false,
        babelrc: false,
        plugins: [
          () => ({
            pre() {
              const rewriter = Error.prepareStackTrace;
              expect(rewriter).toBeNull();
              babel.parseSync("bar;", { configFile: false, babelrc: false });
              expect(Error.prepareStackTrace).toBe(rewriter);
              expect(Error.stackTraceLimit).toBeGreaterThanOrEqual(50);
            },
          }),
        ],
      });
      expect(Error.prepareStackTrace).toBeNull();
      expect(Error.stackTraceLimit).toBe(10);
    } finally {
      Error.prepareStackTrace = prepareStackTrace;
      Error.stackTraceLimit = stackTraceLimit;
    }
  });

  it("restores stack settings only after all overlapping calls finish", async function () {
    const { prepareStackTrace, stackTraceLimit } = Error;
    const releases = [];
    const pending = [];
    try {
      Error.prepareStackTrace = null;
      Error.stackTraceLimit = 10;
      for (let i = 0; i < 2; i++) {
        const { promise: entered, resolve: started } = Promise.withResolvers();
        const { promise: paused, resolve: resume } = Promise.withResolvers();
        releases.push(resume);
        pending.push(
          babel.transformAsync("foo;", {
            configFile: false,
            babelrc: false,
            plugins: [
              () => ({
                async pre() {
                  started();
                  await paused;
                },
              }),
            ],
          }),
        );
        await entered;
      }
      const rewriter = Error.prepareStackTrace;
      releases[0]();
      await pending[0];
      expect(Error.prepareStackTrace).toBe(rewriter);
      expect(Error.prepareStackTrace).toBeNull();
      expect(Error.stackTraceLimit).toBeGreaterThanOrEqual(50);
      releases[1]();
      await pending[1];
      expect(Error.prepareStackTrace).toBeNull();
      expect(Error.stackTraceLimit).toBe(10);
    } finally {
      for (const release of releases) release();
      await Promise.allSettled(pending);
      Error.prepareStackTrace = prepareStackTrace;
      Error.stackTraceLimit = stackTraceLimit;
    }
  });

  it("preserves synchronous callback timing and restores settings before a callback throws", function () {
    const { prepareStackTrace, stackTraceLimit } = Error;
    try {
      Error.prepareStackTrace = null;
      Error.stackTraceLimit = 10;
      let returned = false;
      const callback = jest.fn(() => {
        expect(returned).toBe(false);
        expect(Error.prepareStackTrace).toBeNull();
        expect(Error.stackTraceLimit).toBe(10);
      });
      babel.parse("foo;", { configFile: false, babelrc: false }, callback);
      returned = true;
      expect(callback).toHaveBeenCalledTimes(1);
      expect(() =>
        babel.parse("foo;", { configFile: false, babelrc: false }, () => {
          expect(Error.prepareStackTrace).toBeNull();
          throw new Error("user callback failure");
        }),
      ).toThrow("user callback failure");
      babel.parseSync("foo;", { configFile: false, babelrc: false });
      expect(Error.prepareStackTrace).toBeNull();
      expect(Error.stackTraceLimit).toBe(10);
    } finally {
      Error.prepareStackTrace = prepareStackTrace;
      Error.stackTraceLimit = stackTraceLimit;
    }
  });

  it("keeps hooks installed by other code during a call, and keeps hiding frames", function () {
    const { prepareStackTrace, stackTraceLimit } = Error;
    const foreign = (err, trace) => `${err}\n    at ${trace.join("\n    at ")}`;
    try {
      Error.prepareStackTrace = null;
      Error.stackTraceLimit = 10;
      babel.transformSync("foo;", {
        configFile: false,
        babelrc: false,
        plugins: [
          () => ({
            pre() {
              Error.prepareStackTrace = foreign;
              Error.stackTraceLimit = 33;
            },
          }),
        ],
      });
      expect(Error.prepareStackTrace).toBe(foreign);
      expect(Error.stackTraceLimit).toBe(33);
      Error.stackTraceLimit = 10;
      // Frames are still hidden, and formatted by the current hook.
      expectError(() => {
        babel.parseSync("foo;", { root: fixture("invalid-json") });
      }).toMatch(
        /\n\s+at .*\/invalid-json\/babel\.config\.json\n\s+at Module\.parseSync /,
      );
      expect(Error.prepareStackTrace).toBe(foreign);
    } finally {
      Error.prepareStackTrace = prepareStackTrace;
      Error.stackTraceLimit = stackTraceLimit;
    }
  });

  it("should not throw in `node --frozen-intrinsics`", function () {
    expect(
      spawnSync(
        process.execPath,
        [
          "--frozen-intrinsics",
          "--input-type=module",
          "-e",
          `
        import * as babel from "../lib/index.js";
        babel.parseSync("foo;", {
          root: String.raw\`${fixture("valid")}\`,
        });
        console.log("%done%");
        `,
        ],
        { cwd: __dirname },
      ).output + "",
    ).toContain("%done%");
  });
});

expect.extend({
  toMatchTemplate(received, parts, ...replacements) {
    let pass = true;

    if (!received.startsWith(parts[0])) {
      pass = false;
    } else {
      let index = parts[0].length;

      for (let i = 1; i < parts.length - 1; i++) {
        const partStart = received.indexOf(parts[i], index);
        if (partStart === -1) {
          pass = false;
          break;
        }
        const holeCandidate = received.slice(index, partStart);
        const hole = replacements[i - 1];
        const matcher =
          hole instanceof RegExp ? expect.stringMatching(hole) : hole;
        if (!matcher.asymmetricMatch(holeCandidate)) {
          pass = false;
          break;
        }
        index = partStart + parts[i].length;
      }
    }

    return {
      pass,
      message: () => {
        return `${received} did not match provided template.`;
      },
    };
  },
});
