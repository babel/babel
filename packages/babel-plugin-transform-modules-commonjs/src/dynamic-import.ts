// Heavily inspired by
// https://github.com/airbnb/babel-plugin-dynamic-import-node/blob/master/src/utils.js

import type { File, NodePath } from "@babel/core";
import { type types as t, template } from "@babel/core";
import {
  buildDynamicImport,
  buildImportSync,
  wrapDynamicImportInterop,
  type RewriteModuleStatementsAndPrepareHeaderOptions,
} from "@babel/helper-module-transforms";

type ImportInterop = NonNullable<
  RewriteModuleStatementsAndPrepareHeaderOptions["importInterop"]
>;

export function transformDynamicImport(
  path: NodePath<t.CallExpression | t.ImportExpression>,
  // Whether this is `import.sync()`: it maps to a plain `require()` call,
  // which is synchronous too.
  sync: boolean,
  importInterop: ImportInterop,
  esNamespaceOnly: boolean,
  file: File,
  wrapNamespace?: ((ns: t.Expression) => t.Expression) | null,
) {
  const builder = (specifier: t.Expression) => {
    const ns = wrapDynamicImportInterop(
      file.path,
      template.expression.ast`require(${specifier})`,
      specifier,
      { importInterop, filename: file.opts.filename, sync, esNamespaceOnly },
    );
    return wrapNamespace ? wrapNamespace(ns) : ns;
  };
  path.replaceWith(
    sync
      ? buildImportSync(path.node as t.ImportExpression, builder)
      : buildDynamicImport(path.node, true, false, builder),
  );
}
