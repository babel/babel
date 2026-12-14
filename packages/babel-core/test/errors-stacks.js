import * as babel from "../lib/index.js";

import { commonJS, itGte } from "$repo-utils";
import path from "node:path";
import { spawnSync } from "node:child_process";

const { __dirname } = commonJS(import.meta.url);

const nodeGte12 = itGte("12.0.0");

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
      /node_modules\/\.store\/(.+?)-(?:npm|virtual|patch|condition)-[^/]+\/package\//g,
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

    // This is only needed because Node.js < 16 (and old Jest) stack traces
    // are quite different from newer stack traces.
    // TODO(Babel 8): Delete this code
    {
      // Node.js <= 14
      stack = stack.replace(
        "\n    at Module._extensions..js (... internal node frames ...)",
        "",
      );
      stack = stack.replace(
        "\n    at Object.require.extensions.<computed> [as .js] (<CWD>/node_modules/ts-node/src/index.ts:_:_)",
        "",
      );
      // Node.js <= 10
      stack = stack.replace(/(?:Object|undefined)(?=\.parseSync)/g, "Module");
      stack = stack.replace(
        /(?:run|Object\.<anonymous>) \((<CWD>[^)]+)\)/g,
        "$1",
      );
      stack = replaceAll(
        stack,
        "at ... internal jest frames ...\n    at Module.parseSync",
        "at require (... internal node frames ...)\n    at Module.parseSync",
      );
      stack = replaceAll(
        stack,
        "\n    at ... internal jest frames ...\n    at new Promise (<anonymous>)",
        "",
      );
      // For some reason this is only there in Node.js 10
      stack = stack.replace(
        "\n    at process._tickCallback (... internal node frames ...)",
        "",
      );
      // Node.js 8
      stack = stack.replace(/\n\s*at <anonymous>$/g, "");
      // Node.js 6
      stack = stack.replace(
        /(at \w+ \([^)]+\)\n\s*at) next \(native\)/g,
        "$1 next (<anonymous>)",
      );
    }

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
          at Module.parseSync (<CWD>/packages/babel-core/src/parse.ts:_:_)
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
          at Module.parseSync (<CWD>/packages/babel-core/src/parse.ts:_:_)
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
          at <CWD>/packages/babel-core/test/fixtures/errors/error-config-file/babel.config.js:_:_
          at require (... internal node frames ...)
          at Module.parseSync (<CWD>/packages/babel-core/src/parse.ts:_:_)
          at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
          at expectError (<CWD>/packages/babel-core/test/errors-stacks.js:_:_)
          at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
          at ... internal jest frames ..."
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
          at <CWD>/packages/babel-core/test/fixtures/errors/error-config-file-more-frames/babel.config.js:_:_
          at require (... internal node frames ...)
          at Module.parseSync (<CWD>/packages/babel-core/src/parse.ts:_:_)
          at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
          at expectError (<CWD>/packages/babel-core/test/errors-stacks.js:_:_)
          at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
          at ... internal jest frames ..."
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
          at Module.parseSync (<CWD>/packages/babel-core/src/parse.ts:_:_)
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
          at Module.parseSync (<CWD>/packages/babel-core/src/parse.ts:_:_)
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
          at Module.parseSync (<CWD>/packages/babel-core/src/parse.ts:_:_)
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
          at Module.parseSync (<CWD>/packages/babel-core/src/parse.ts:_:_)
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
      "Error: .sourceType must be \\"module\\", \\"commonjs\\", \\"script\\", \\"unambiguous\\", or undefined
          at <CWD>/packages/babel-core/test/fixtures/errors/invalid-option/babel.config.json
          at Module.parseSync (<CWD>/packages/babel-core/src/parse.ts:_:_)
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
      "Error: .sourceType must be \\"module\\", \\"commonjs\\", \\"script\\", \\"unambiguous\\", or undefined
          at Module.parseSync (<CWD>/packages/babel-core/src/parse.ts:_:_)
          at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
          at expectError (<CWD>/packages/babel-core/test/errors-stacks.js:_:_)
          at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
          at ... internal jest frames ..."
    `);
  });

  it("internal errors have the full stack trace", function () {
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
    }).toMatchTemplate`\
Error: Internal error! This is a fake bug :)
    at Array.map (<CWD>/packages/babel-core/test/errors-stacks.js:_:_)
    at ${/loadOneConfig|findRootConfig/} (<CWD>/packages/babel-core/src/config/files/configuration.ts:_:_)
    at next (<anonymous>)
    at buildRootChain (<CWD>/packages/babel-core/src/config/config-chain.ts:_:_)
    at next (<anonymous>)
    at loadPrivatePartialConfig (<CWD>/packages/babel-core/src/config/partial.ts:_:_)
    at next (<anonymous>)
    at ${/loadFullConfig|loadConfig/} (<CWD>/packages/babel-core/src/config/full.ts:_:_)
    at next (<anonymous>)
    at parse (<CWD>/packages/babel-core/src/parse.ts:_:_)
    at next (<anonymous>)
    at evaluateSync (<CWD>/node_modules/gensync/index.js:_:_)
    at fn (<CWD>/node_modules/gensync/index.js:_:_)
    at stopHiding - secret - don't use this - v1 (<CWD>/packages/babel-core/src/errors/rewrite-stack-trace.ts:_:_)
    at Module.parseSync (<CWD>/packages/babel-core/src/parse.ts:_:_)
    at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
    at expectError (<CWD>/packages/babel-core/test/errors-stacks.js:_:_)
    at <CWD>/packages/babel-core/test/errors-stacks.js:_:_
    at ... internal jest frames ...\
`;
    // TODO(Babel 8): We do not need regexps anymore in the matcher above
  });

  nodeGte12("should not throw in `node --frozen-intrinsics`", function () {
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
