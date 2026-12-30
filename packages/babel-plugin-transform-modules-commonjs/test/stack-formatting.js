import * as babel from "@babel/core";

import transformCommonJS from "../lib/index.js";

function countFormattedStacks(fn) {
  const { prepareStackTrace } = Error;
  let count = 0;
  Error.prepareStackTrace = error => {
    count++;
    return String(error);
  };
  try {
    fn();
  } finally {
    // `expect` itself reads stacks, so restore this before asserting.
    Error.prepareStackTrace = prepareStackTrace;
  }
  return count;
}

test.each([false, true])(
  "adding __esModule does not format an error stack (enumerableModuleMeta: %s)",
  enumerableModuleMeta => {
    const transform = () =>
      babel.transformSync("export default 1;", {
        configFile: false,
        babelrc: false,
        assumptions: { enumerableModuleMeta },
        plugins: [transformCommonJS],
      });

    // Loading the plugin and its first use also create template builders.
    transform();

    expect(countFormattedStacks(transform)).toBe(0);
  },
);
