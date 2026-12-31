async function f() {
  await import("./a.js", { exports: await getExports() });
  await import(`./a.js`, { exports: await getExports() });
  import.sync("./a.js", { exports: await getExports() });
}
