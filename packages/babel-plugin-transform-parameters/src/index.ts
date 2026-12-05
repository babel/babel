import { declare } from "@babel/helper-plugin-utils";
import { types as t } from "@babel/core";
import convertFunctionParams, {
  findArgumentsWriter,
  readsMappedArguments,
  unmapArguments,
} from "./params.ts";
import convertFunctionRest from "./rest.ts";
import {
  recordArgumentsUsage,
  recordParametersLowering,
} from "./shadow-utils.ts";
export { convertFunctionParams };
export {
  isDefaultEvaluationObservable,
  isPatternEvaluationObservable,
  readsMappedArguments,
  unmapArguments,
} from "./params.ts";
export {
  declareMovedParams,
  getBlockFunctionNames,
  getParamNames,
  getParamReferenceSite,
  getParamsInitBlock,
  isRedeclaredInBody,
  moveParamToTemporary,
  recordArgumentsUsage,
  removeStatement,
  skipTypeAnnotationsVisitor,
} from "./shadow-utils.ts";

export interface Options {
  /** @deprecated Use the `ignoreFunctionLength` assumption instead. */
  loose?: boolean;
}

export default declare((api, options: Options) => {
  api.assertVersion(REQUIRED_VERSION("^7.0.0-0 || ^8.0.0"));

  if ("loose" in options) {
    console.warn(
      "@babel/plugin-transform-parameters: The 'loose' option has been deprecated, " +
        "use the `ignoreFunctionLength` assumption instead (https://babeljs.io/assumptions).",
    );
  }

  const ignoreFunctionLength =
    api.assumption("ignoreFunctionLength") ?? options.loose;
  // Todo(BABEL 8): Consider default it to false
  const noNewArrows = api.assumption("noNewArrows") ?? true;

  return {
    name: "transform-parameters",

    pre(file) {
      recordArgumentsUsage(file);
      recordParametersLowering(file);
    },

    visitor: {
      Function(path) {
        // Nothing to convert
        if (path.node.params.every(param => t.isIdentifier(param))) return;

        if (
          path.isArrowFunctionExpression() &&
          path.node.params.some(
            param => t.isRestElement(param) || t.isAssignmentPattern(param),
          )
        ) {
          // default/rest visitors require access to `arguments`, so it cannot be an arrow
          path.arrowFunctionToExpression({
            allowInsertArrowWithRest: false,
            noNewArrows,
          });

          // In some cases arrowFunctionToExpression replaces the function with a wrapper.
          // Return early; the wrapped function will be visited later in the AST traversal.
          if (!path.isFunctionExpression()) return;
        }

        // Read before `arguments` accesses are added for the rest parameter
        const keepArgumentsUnmapped = readsMappedArguments(path);

        // Declared by convertFunctionParams, whose parameters are read from
        // it like the rest parameter
        const argumentsCopy =
          findArgumentsWriter(path, !!ignoreFunctionLength) !== -1
            ? path.scope.generateUidIdentifier("arguments")
            : null;
        const convertedRest = convertFunctionRest(
          path,
          undefined,
          argumentsCopy ?? undefined,
        );
        const convertedParams = convertFunctionParams(
          path,
          ignoreFunctionLength,
          undefined,
          undefined,
          undefined,
          keepArgumentsUnmapped,
          argumentsCopy,
        );
        if (convertedRest && !convertedParams && keepArgumentsUnmapped) {
          unmapArguments(path);
        }

        if (convertedRest || convertedParams) {
          // Manually reprocess this scope to ensure that the moved params are updated.
          path.scope.crawl();
        }
      },
    },
  };
});
