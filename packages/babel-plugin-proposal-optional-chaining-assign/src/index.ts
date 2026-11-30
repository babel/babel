import { declare } from "@babel/helper-plugin-utils";
import syntaxOptionalChainingAssign from "@babel/plugin-syntax-optional-chaining-assign";
import { skipTransparentExprWrappers } from "@babel/helper-skip-transparent-expression-wrappers";
import { transformOptionalChain } from "@babel/helper-optional-chaining";

export default declare(api => {
  api.assertVersion(REQUIRED_VERSION("^7.22.5 || ^8.0.0"));

  const assumptions = {
    noDocumentAll: api.assumption("noDocumentAll") ?? false,
    pureGetters: api.assumption("pureGetters") ?? false,
  };

  return {
    name: "transform-optional-chaining-assign",
    inherits: syntaxOptionalChainingAssign,

    visitor: {
      AssignmentExpression(path) {
        const left = path.get("left");
        if (!left.isExpression()) return;
        const lhs = skipTransparentExprWrappers(left);
        if (!lhs.isOptionalMemberExpression()) return;

        transformOptionalChain(lhs, assumptions);
      },
    },
  };
});
