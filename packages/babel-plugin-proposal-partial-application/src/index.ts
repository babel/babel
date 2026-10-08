import { declare } from "@babel/helper-plugin-utils";
import { isRequired } from "@babel/helper-compilation-targets";
import syntaxPartialApplication from "@babel/plugin-syntax-partial-application";
import type { Options as SyntaxOptions } from "@babel/plugin-syntax-partial-application";
import { createVisitor as createVisitor2018_07 } from "./transform-2018-07.ts";
import { createVisitor as createVisitor2021_10 } from "./transform-2021-10.ts";

export type Options = SyntaxOptions;

export default declare((api, options: Options) => {
  api.assertVersion(REQUIRED_VERSION("^7.0.0-0 || ^8.0.0"));

  if (options?.version === "2021-10") {
    const visitor = createVisitor2021_10(
      {
        noDocumentAll: api.assumption("noDocumentAll") ?? false,
        pureGetters: api.assumption("pureGetters") ?? false,
      },
      // When the targets support optional chaining, keep the `?.`s that a
      // partial application does not depend on. Otherwise they are going to
      // be transformed anyway, and lowering the whole chain at once gives a
      // smaller output.
      !isRequired("transform-optional-chaining", api.targets()),
    );
    return {
      name: "proposal-partial-application",
      inherits: syntaxPartialApplication,

      visitor: {
        // Run before other plugins, so that optional chains containing
        // partial applications are lowered before they are visited.
        Program(path) {
          path.traverse(visitor);
        },
      },
    };
  }

  return {
    name: "proposal-partial-application",
    inherits: syntaxPartialApplication,

    visitor: createVisitor2018_07(),
  };
});
