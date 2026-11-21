async function f() {
  return import.sync(await getSpecifier());
}
function* g() {
  return import.sync(yield);
}
function* h() {
  return import.sync({ [yield]() {} });
}
