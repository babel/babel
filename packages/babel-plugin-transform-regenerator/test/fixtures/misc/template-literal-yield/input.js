function* beforeYield() {
  return `a${x}b${y}c${yield 1}d${z}e`;
}

function* betweenYields() {
  return `a${x}b${yield 1}c${y}d${yield 2}e${z}f`;
}

function* onlyYields() {
  return `${yield 1}${yield 2}`;
}

function* noSubstitutionBeforeYield() {
  return `a${yield 1}b${x}c`;
}

function* statement() {
  `${x}${yield 1}`;
}

function* nonLeapingTemplateNextToYield() {
  return [`${x}`, (x = 1, yield 2)];
}
