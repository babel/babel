var memo, heritage, earlier, later;

var A = (memo = a(), class {
  [memo]() {}
});

var B = class extends (heritage = b(), Object) {
  [heritage]() {}
};

var C = class {
  [(earlier = c(), "c")]() {}
  [earlier]() {}
};

var D = class {
  [later]() {}
  [(later = d(), "d")]() {}
};
