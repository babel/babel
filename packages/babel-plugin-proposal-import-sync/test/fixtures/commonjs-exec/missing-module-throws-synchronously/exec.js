let result = "not called";
try {
  result = import.sync("./does-not-exist.js");
} catch (e) {
  result = e.code;
}
expect(result).toBe("MODULE_NOT_FOUND");
