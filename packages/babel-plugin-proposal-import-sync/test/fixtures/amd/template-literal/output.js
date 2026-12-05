define(["require"], function (_require) {
  "use strict";

  babelHelpers.interopRequireWildcard(_require(`./foo.js`));
  babelHelpers.interopRequireWildcard(_require(`./${name}.js`));
});
