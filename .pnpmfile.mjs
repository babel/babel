// pnpm hooks: https://pnpm.io/pnpmfile

import { createConditionsPnpmfile } from "./scripts/conditions/index.ts";

// The conditions that `condition:` dependency ranges and the "conditions"
// field of package.json can test, see scripts/conditions/index.ts. Their values
// come from the environment variables with the same names.
export const conditions = {
  BABEL_9_BREAKING: { default: false },
};

export const { hooks, resolvers, fetchers } =
  createConditionsPnpmfile(conditions);
