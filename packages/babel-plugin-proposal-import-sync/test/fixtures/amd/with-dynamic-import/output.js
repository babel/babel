define(["require", "exports", "./foo.js"], function (_require, _exports, _foo) {
  "use strict";

  Object.defineProperty(_exports, "__esModule", {
    value: true
  });
  _exports.sync = _exports.promise = void 0;
  _foo = babelHelpers.interopRequireDefault(_foo);
  const sync = _exports.sync = babelHelpers.interopRequireWildcard(_require("./bar.js"));
  const promise = _exports.promise = new Promise((_resolve, _reject) => _require(["./baz.js"], imported => _resolve(babelHelpers.interopRequireWildcard(imported)), _reject));
});
