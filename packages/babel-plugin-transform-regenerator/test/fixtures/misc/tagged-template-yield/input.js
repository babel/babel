function* plainTag() {
  return tag`a${x}b${yield 1}c${y}d`;
}

function* memberTag() {
  return obj.m`a${x}b${yield 1}c${y}d`;
}

function* computedMemberTag() {
  return obj[key]`a${yield 1}b`;
}

function* leapingMemberTagObject() {
  return (yield 1).m`a${x}b`;
}

function* leapingTag() {
  return (yield 1)`a${x}b`;
}

function* memberTagStatement() {
  obj.m`a${yield 1}b`;
}
