let _ref;
// Only classes whose definition has no effects are pure
let Pure = /*#__PURE__*/(() => {
  "use strict";

  var _Pure_brand = /*#__PURE__*/new WeakSet();
  class Pure {
    constructor() {
      babelHelpers.classPrivateMethodInitSpec(this, _Pure_brand);
    }
  }
  function _method() {}
  return Pure;
})();
let ComputedKey = (() => {
  "use strict";

  var _ComputedKey_brand = /*#__PURE__*/new WeakSet();
  _ref = (++n, "x");
  class ComputedKey {
    constructor() {
      babelHelpers.classPrivateMethodInitSpec(this, _ComputedKey_brand);
    }
    [_ref]() {}
  }
  function _method2() {}
  return ComputedKey;
})();
let Heritage = (() => {
  "use strict";

  var _Heritage_brand = /*#__PURE__*/new WeakSet();
  class Heritage extends (++n, Object) {
    constructor(...args) {
      super(...args);
      babelHelpers.classPrivateMethodInitSpec(this, _Heritage_brand);
    }
  }
  function _method3() {}
  return Heritage;
})();
let StaticBlock = (() => {
  "use strict";

  var _StaticBlock_brand = /*#__PURE__*/new WeakSet();
  class StaticBlock {
    constructor() {
      babelHelpers.classPrivateMethodInitSpec(this, _StaticBlock_brand);
    }
  }
  function _method4() {}
  ++n;
  return StaticBlock;
})();
