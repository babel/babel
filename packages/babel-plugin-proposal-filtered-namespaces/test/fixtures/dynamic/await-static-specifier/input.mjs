async function f() {
  await import("./a.js", { exports: await getExports() });
  await import(`./a.js`, { exports: await getExports() });
}
