// Babel assumes that builtins are not modified: the heritage is not memoised,
// so that its class is still wrapped
class A extends HTMLElement {
  [key()] = 1;
}
