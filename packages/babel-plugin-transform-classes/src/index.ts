import { declare } from "@babel/helper-plugin-utils";
import { isRequired } from "@babel/helper-compilation-targets";
import annotateAsPure from "@babel/helper-annotate-as-pure";
import { types as t } from "@babel/core";
import globalsBrowserUpper from "@babel/helper-globals/data/browser-upper.json" with { type: "json" };
import globalsBuiltinUpper from "@babel/helper-globals/data/builtin-upper.json" with { type: "json" };
import transformClass from "./transformClass.ts";
import { inlineIntoStrictFunction } from "./strict-mode.ts";

const builtinClasses = new Set([
  ...globalsBrowserUpper,
  ...globalsBuiltinUpper,
]);

// The "Iterator" global is removed because the Babel construct helper
// packages/babel-helpers/src/helpers/construct.ts, emitted from the wrapNativeSuper helper,
// // will invoke it with `new Iterator()` when native Reflect.construct is not available.
// However, the abstract class Iterator can not be invoked with new. Since the `builtinClasses`
// is used for the superIsCallableConstructor assumption, we should prioritize the spec mode
builtinClasses.delete("Iterator");

export interface Options {
  /** @deprecated Use the 'setClassMethods', 'constantSuper', 'superIsCallableConstructor', 'noClassCalls', 'noClassPrototypeAssign', and 'noConstructorPrimitiveReturn' assumptions instead. */
  loose?: boolean;
}

export default declare((api, options: Options) => {
  api.assertVersion(REQUIRED_VERSION("^7.0.0-0 || ^8.0.0"));

  if ("loose" in options) {
    console.warn(
      "@babel/plugin-transform-classes: The 'loose' option has been deprecated, " +
        "use the 'setClassMethods', 'constantSuper', 'superIsCallableConstructor', 'noClassCalls', 'noClassPrototypeAssign', and 'noConstructorPrimitiveReturn' assumptions instead (https://babeljs.io/assumptions).",
    );
  }

  const { loose = false } = options;

  const setClassMethods = api.assumption("setClassMethods") ?? loose;
  const constantSuper = api.assumption("constantSuper") ?? loose;
  const superIsCallableConstructor =
    api.assumption("superIsCallableConstructor") ?? loose;
  const noClassCalls = api.assumption("noClassCalls") ?? loose;
  const noClassPrototypeAssign =
    api.assumption("noClassPrototypeAssign") ?? loose;
  const noConstructorPrimitiveReturn =
    api.assumption("noConstructorPrimitiveReturn") ?? loose;
  const noUninitializedThis = api.assumption("noUninitializedThis") ?? false;
  const supportUnicodeId = !isRequired(
    "transform-unicode-escapes",
    api.targets(),
  );

  // todo: investigate traversal requeueing
  const VISITED = new WeakSet();

  return {
    name: "transform-classes",

    visitor: {
      ExportDefaultDeclaration(path) {
        if (!path.get("declaration").isClassDeclaration()) return;

        path.splitExportDeclaration();
      },
      ClassDeclaration(path) {
        const { node } = path;

        const ref = node.id
          ? t.cloneNode(node.id)
          : path.scope.generateUidIdentifier("class");

        path.replaceWith(
          t.variableDeclaration("let", [
            t.variableDeclarator(ref, t.toExpression(node)),
          ]),
        );
      },

      ClassExpression(path, state) {
        const { node } = path;
        if (VISITED.has(node)) return;

        const replacement = path.ensureFunctionName(supportUnicodeId);
        if (replacement && replacement.node !== node) return;

        VISITED.add(node);

        const [replacedPath] = path.replaceWith(
          transformClass(
            path,
            state.file,
            builtinClasses,
            {
              setClassMethods,
              constantSuper,
              superIsCallableConstructor,
              noClassCalls,
              noClassPrototypeAssign,
              noConstructorPrimitiveReturn,
              noUninitializedThis,
            },
            supportUnicodeId,
          ),
        );

        if (!replacedPath.isCallExpression()) return;
        if (inlineIntoStrictFunction(replacedPath)) {
          // The inlined statements are visited in their new position
          replacedPath.skip();
        } else {
          annotateAsPure(replacedPath);
          const callee = replacedPath.get("callee");
          if (callee.isArrowFunctionExpression()) {
            // This is an IIFE, so we don't need to worry about the noNewArrows assumption
            callee.arrowFunctionToExpression();
          }
        }
      },
    },
  };
});
