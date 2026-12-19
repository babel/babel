async function f() {
  await import("./no-interop.js", { exports: await getExports() });
}
