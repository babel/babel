System.register(["foo", "foo-bar", "./directory/foo-bar"], function (_export, _context) {
  "use strict";

  var foo, foo2, bar, bar2, test2;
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
    setters: [function (_foo) {
      foo = _foo.default;
      foo2 = _foo;
      bar = _foo.bar;
      bar2 = _foo.foo;
      var _exportObj = {
        __proto__: null
      };
      if ({}.hasOwnProperty.call(_foo, "default")) {
        _exportObj.foo = foo;
      }
      _publishChanges(_exportObj);
    }, function (_fooBar) {}, function (_directoryFooBar) {}],
    execute: function () {
      _export("test2", test2 = 5);
      _export("default", foo);
    }
  };
});
