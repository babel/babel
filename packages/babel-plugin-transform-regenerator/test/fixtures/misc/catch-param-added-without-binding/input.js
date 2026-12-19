async function f(input) {
  try {
    await input;
  } catch {
    return "caught";
  }
}
