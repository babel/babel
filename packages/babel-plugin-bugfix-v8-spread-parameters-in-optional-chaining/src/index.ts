import { declare } from "@babel/helper-plugin-utils";
import {
  transformOptionalChain,
  type OptionalChain,
} from "@babel/helper-optional-chaining";
import { shouldTransform } from "./util.ts";
import type { NodePath } from "@babel/core";

export default declare(api => {
  api.assertVersion(REQUIRED_VERSION("^7.0.0-0 || ^8.0.0"));

  const assumptions = {
    noDocumentAll: api.assumption("noDocumentAll") ?? false,
    pureGetters: api.assumption("pureGetters") ?? false,
  };

  return {
    name: "bugfix-v8-spread-parameters-in-optional-chaining",

    visitor: api.traverse.explode({
      "OptionalCallExpression|OptionalMemberExpression"(
        path: NodePath<OptionalChain>,
      ) {
        if (shouldTransform(path)) {
          transformOptionalChain(path, assumptions);
        }
      },
    }),
  };
});
