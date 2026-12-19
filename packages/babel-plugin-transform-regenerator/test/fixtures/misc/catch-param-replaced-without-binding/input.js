async function f(input) {
  try {
    await input;
  } catch ({ errors }) {
    return errors;
  }
}
