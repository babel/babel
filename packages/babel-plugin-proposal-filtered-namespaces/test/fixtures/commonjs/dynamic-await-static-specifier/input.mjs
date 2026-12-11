async function f() {
  await import("./no-interop.js", { exports: await getExports() });
  import.sync("./no-interop.js", { exports: await getExports() });
}
