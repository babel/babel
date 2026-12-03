function* earlier(y = () => b, { a = b, ...r }, b) {
  yield [y(), a, r];
}

function* later({ a = b, ...r }, b, c = () => b) {
  b = 4;
  yield c();
}

function defaulted(y = () => b, { ...r }, b = r) {
  return y();
}

function afterConflict({ a = b, ...r }, c = r, b) {
  return a;
}

function restAfterConflict({ a = b, ...r }, c = r, ...b) {
  return [a, b];
}
