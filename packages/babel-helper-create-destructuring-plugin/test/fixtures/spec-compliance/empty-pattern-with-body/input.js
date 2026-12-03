function f(o) {
  with (o) var {} = {};
  with (o) ({} = {});
  label: var {} = {};
  if (o) var {} = {};
  else ({} = {});
  return 1;
}
