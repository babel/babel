import { declare } from "@babel/helper-plugin-utils";
import {
  transformOptionalChain as transformOptionalChainHelper,
  type OptionalChain,
  type OptionalChainAssumptions,
} from "@babel/helper-optional-chaining";
import type { NodePath, types as t } from "@babel/core";

export interface Options {
  /** @deprecated Use the `noDocumentAll` and `pureGetters` assumptions instead. */
  loose?: boolean;
}
export default declare((api, options: Options) => {
  api.assertVersion(REQUIRED_VERSION("^7.0.0-0 || ^8.0.0"));

  if ("loose" in options) {
    console.warn(
      "@babel/plugin-transform-optional-chaining: The 'loose' option has been deprecated, " +
        "use the `noDocumentAll` and `pureGetters` assumptions instead (https://babeljs.io/assumptions).",
    );
  }

  const { loose = false } = options;
  const assumptions: OptionalChainAssumptions = {
    noDocumentAll: api.assumption("noDocumentAll") ?? loose,
    pureGetters: api.assumption("pureGetters") ?? loose,
  };

  return {
    name: "transform-optional-chaining",
    manipulateOptions: undefined,
    visitor: api.traverse.explode({
      "OptionalCallExpression|OptionalMemberExpression"(
        path: NodePath<OptionalChain>,
      ) {
        transformOptionalChainHelper(path, assumptions);
      },
    }),
  };
});

/**
 * @deprecated Use `transformOptionalChain` from `@babel/helper-optional-chaining`
 */
export function transform(
  path: NodePath<OptionalChain>,
  assumptions: OptionalChainAssumptions,
) {
  transformOptionalChainHelper(path, assumptions);
}

/**
 * @deprecated Use `transformOptionalChain` from `@babel/helper-optional-chaining`
 */
export function transformOptionalChain(
  path: NodePath<OptionalChain>,
  assumptions: OptionalChainAssumptions,
  replacementPath: NodePath<t.Expression>,
  ifNullish: t.Expression,
  wrapLast?: (value: t.Expression) => t.Expression,
) {
  transformOptionalChainHelper(path, assumptions, {
    replacementPath,
    ifNullish,
    wrapLast,
  });
}
