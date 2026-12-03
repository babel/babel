// A declaration completes empty: the effects of a lowered declaration must
// not change the completion value of a script.
function check(code) {
  const lowered = transform(code, {
    configFile: false,
    sourceType: "script",
    plugins: [
      "@babel/plugin-transform-destructuring",
      "@babel/plugin-transform-object-rest-spread",
    ],
  }).code;
  expect((0, eval)(lowered)).toEqual((0, eval)(code));
}

check("42; var [] = new Set([1]);");
check("42; let [] = [], {} = new Map();");
check("42; var [] = [1], { ...rest } = { a: 1 };");
check("42; { const [] = new Set([1]); }");
check("42; var [] = new Set([1]); 7;");
