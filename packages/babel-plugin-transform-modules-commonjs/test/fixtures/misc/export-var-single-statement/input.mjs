export { a, b, c, d, e, f, g, h, i, j, k };

if (true) var a = () => 1;
if (true) var b = 1, c = () => 2;
if (true) var { d, e, f } = { d: 1, e: 2, f: 3 };
if (true) label: var { g, h } = { g: 1, h: 2 };
while (cond) var i = () => 1;
do var j = () => 1; while (false);
for (const x of [1]) var { k } = { k: x };
