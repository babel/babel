System.register(["dep"], function (_export, _context) {
  "use strict";

  var value;
  var _published = {
    __proto__: null
  };
  function _publishChanges(packet) {
    var changed = false;
    for (var name in packet) {
      var value = packet[name],
        old = _published[name];
      if (name in _published && (old === value ? old !== 0 || 1 / old === 1 / value : old !== old && value !== value)) {
        delete packet[name];
      } else {
        _published[name] = value;
        changed = true;
      }
    }
    if (changed) _export(packet);
  }
  return {
    setters: [function (_dep) {
      value = _dep.value;
      var _exportObj = {
        __proto__: null
      };
      for (var _key in _dep) {
        if (_key !== "default" && _key !== "__esModule") _exportObj[_key] = _dep[_key];
      }
      if ({}.hasOwnProperty.call(_dep, "value")) {
        _exportObj.default = value;
      }
      _publishChanges(_exportObj);
    }],
    execute: function () {}
  };
});
