"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.sync = exports.promise = void 0;
var _foo = babelHelpers.interopRequireDefault(require("./foo.js"));
const sync = exports.sync = babelHelpers.interopRequireWildcard(require("./bar.js"));
const promise = exports.promise = Promise.resolve().then(() => babelHelpers.interopRequireWildcard(require("./baz.js")));
