var k = { toString: () => "p" };
o[k] &&= 2;
o[getKey()] ||= 2;
o[k] ??= 2;
o["p"] ??= 2;
o[i + 1] ??= 2;
o[i++] ??= 2;
const s = "p";
o[s] ??= 2;
