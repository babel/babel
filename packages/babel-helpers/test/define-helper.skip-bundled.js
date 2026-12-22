import testRunner from "@babel/helper-transform-fixture-test-runner";

testRunner(
  new URL("./define-helper-fixtures", import.meta.url),
  "define-helper",
);
