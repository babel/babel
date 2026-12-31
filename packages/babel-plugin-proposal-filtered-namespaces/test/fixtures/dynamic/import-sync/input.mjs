import.sync("./a.js", { exports: ["b", "a"] });
import.sync("./a.js", options);
import.sync("./a.js", { with: {} });
import.sync("./a.js");

async function* f() {
  import.sync(await x, yield y);
}
