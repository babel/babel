// Heavily inspired by
// https://github.com/airbnb/babel-plugin-dynamic-import-node/blob/master/src/utils.js

import { types as t, template } from "@babel/core";

export function getStaticSpecifier(
  specifier: t.Expression,
): string | undefined {
  if (t.isStringLiteral(specifier)) return specifier.value;
  if (t.isTemplateLiteral(specifier) && specifier.quasis.length === 1) {
    return specifier.quasis[0].value.cooked ?? undefined;
  }
}

// Template literals already evaluate to a string
function toStringExpression(specifier: t.Expression, value: t.Expression) {
  return t.isTemplateLiteral(specifier)
    ? value
    : t.templateLiteral(
        [t.templateElement({ raw: "" }), t.templateElement({ raw: "" })],
        [value],
      );
}

// Nested functions are not skipped, because their computed keys and
// decorators are evaluated outside of them: at worst, the longer output is
// used when it was not needed.
function containsAwaitOrYield(node: t.Expression) {
  return t.traverseFast(node, node => {
    if (t.isAwaitExpression(node) || t.isYieldExpression(node)) {
      return t.traverseFast.stop;
    }
  });
}

/**
 * Build the replacement of an `import.sync()` call.
 *
 * `builder` receives an expression that evaluates to the specifier as a
 * string, and returns the expression that loads the module. Its result must
 * evaluate that expression right away, and not in a nested function: it can
 * be the original specifier expression.
 */
export function buildImportSync(
  node: t.ImportExpression,
  builder: (specifier: t.Expression) => t.Expression,
): t.Expression {
  const { source: specifier, options } = node;
  if (
    options ||
    getStaticSpecifier(specifier) !== undefined ||
    // @babel/plugin-transform-regenerator cannot compile template literals
    // that contain `yield` (or `await`, once it has become `yield`).
    containsAwaitOrYield(specifier)
  ) {
    return buildDynamicImport(node, false, false, builder);
  }
  // The specifier is converted to a string synchronously, and there are no
  // options to evaluate in between: there is no need to store it.
  return builder(toStringExpression(specifier, specifier));
}

export function buildDynamicImport(
  node: t.CallExpression | t.ImportExpression,
  deferToThen: boolean,
  wrapWithPromise: boolean,
  builder: (specifier: t.Expression) => t.Expression,
): t.Expression {
  const [specifier, options] = (
    t.isCallExpression(node) ? node.arguments : [node.source, node.options]
  ) as [t.Expression, t.Expression | undefined];

  if (getStaticSpecifier(specifier) !== undefined) {
    const result = deferToThen
      ? template.expression.ast`
          Promise.resolve().then(() => ${builder(specifier)})
        `
      : builder(specifier);
    // The options are not used, but they must still be evaluated
    return options ? t.sequenceExpression([options, result]) : result;
  }

  const specifierToString = toStringExpression(
    specifier,
    t.identifier("specifier"),
  );

  let call: t.CallExpression;
  if (deferToThen) {
    call = template.expression.ast`
      (specifier =>
        new Promise(r => r(${specifierToString}))
          .then(s => ${builder(t.identifier("s"))})
      )(${specifier})
    ` as t.CallExpression;
  } else if (wrapWithPromise) {
    call = template.expression.ast`
      (specifier =>
        new Promise(r => r(${builder(specifierToString)}))
      )(${specifier})
    ` as t.CallExpression;
  } else {
    call = template.expression.ast`
      (specifier => ${builder(specifierToString)})(${specifier})
    ` as t.CallExpression;
  }
  // The options are not used, but they must still be evaluated after the
  // specifier
  if (options) call.arguments.push(options);
  return call;
}
