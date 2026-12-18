function f(a = b, { ...r }, b = g()) {
  return [a, b, r];
}
