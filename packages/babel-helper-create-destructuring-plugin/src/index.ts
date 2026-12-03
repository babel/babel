import type { PluginObject } from "@babel/core";
import { isLessThan } from "verkit";
import { recordArgumentsUsage } from "@babel/plugin-transform-parameters";

import { enableFeature, versionKey, type FeatureOptions } from "./features.ts";
import { buildDestructuringVisitor } from "./visitors.ts";

export { FEATURES } from "./features.ts";
export { buildObjectExcludingKeys, unshiftForXStatementBody } from "./util.ts";

export interface Options {
  name: string;
  feature: number;
  options?: FeatureOptions;
  manipulateOptions?: PluginObject["manipulateOptions"];
}

/**
 * Create a plugin lowering destructuring-related syntax. Several plugins
 * created by this factory can be enabled at the same time: they share a
 * single lowering pass, configured with the union of their features.
 */
export function createDestructuringPlugin({
  name,
  feature,
  options = {},
  manipulateOptions,
}: Options): PluginObject {
  return {
    name,
    manipulateOptions,

    pre(file) {
      enableFeature(file, feature, options);
      recordArgumentsUsage(file);

      if (
        !file.get(versionKey) ||
        isLessThan(file.get(versionKey), PACKAGE_JSON.version)
      ) {
        file.set(versionKey, PACKAGE_JSON.version);
      }
    },

    visitor: buildDestructuringVisitor(),
  };
}
