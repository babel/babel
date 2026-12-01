System.register(["dep", "other"], function (_export, _context) {
  "use strict";

  var initial, value, method;
  var _forwardedNames = {
    __proto__: null
  };
  _forwardedNames["initial"] = 1;
  _forwardedNames["before"] = 1;
  _forwardedNames["after"] = 1;
  _forwardedNames["method"] = 1;
  _forwardedNames["direct"] = 1;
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
      initial = _dep.default;
      value = _dep.count;
      method = _dep.toString;
      var _exportObj = {
        __proto__: null
      };
      if ({}.hasOwnProperty.call(_dep, "default")) _exportObj.initial = initial;
      if ({}.hasOwnProperty.call(_dep, "count")) _exportObj.before = value;
      if ({}.hasOwnProperty.call(_dep, "count")) _exportObj.after = value;
      if ({}.hasOwnProperty.call(_dep, "toString")) _exportObj.method = method;
      if ({}.hasOwnProperty.call(_dep, "count")) _exportObj.direct = _dep.count;
      _publishChanges(_exportObj);
    }, function (_other) {
      var _exportObj2 = {
        __proto__: null
      };
      for (var _key in _other) {
        if (_key in _forwardedNames) continue;
        if (_key !== "default" && _key !== "__esModule") _exportObj2[_key] = _other[_key];
      }
      _export(_exportObj2);
    }],
    execute: function () {
      _export("default", value);
    }
  };
});
