/* @minVersion 8.2.0 */

import createModuleNsFilter from "./createModuleNsFilter.ts";

type Namespace = Record<string, unknown>;

export default function _filterModuleNamespaceSync(
  doImport: (extractExports: (options: unknown) => unknown) => Namespace,
): Namespace {
  var names: string[] | undefined;

  var ns = doImport(function (options) {
    if (Object(options) === options) {
      var { exports } = options as { exports?: Iterable<unknown> };
      if (exports !== undefined) {
        if (Object(exports) !== exports) {
          throw new TypeError("import.sync()'s `exports` must be an object");
        }
        names = [];
        for (var name of exports) {
          if (typeof name !== "string") {
            throw new TypeError("import.sync()'s `exports` must be strings");
          }
          names.push(name);
        }
      }
    }
    return options;
  });

  return names ? createModuleNsFilter(names.sort())(ns) : ns;
}
