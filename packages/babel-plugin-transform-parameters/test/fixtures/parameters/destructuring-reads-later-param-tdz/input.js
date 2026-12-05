function f({ a = b }, b) {
  return a;
}

function g([a = b], b, c) {
  return a;
}

const h = ({ a = b }, b) => a;

// Read by a closure, after it is initialized
function i({ a = () => b }, b) {
  return a();
}
