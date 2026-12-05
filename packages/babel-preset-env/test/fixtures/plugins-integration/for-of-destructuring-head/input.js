// transform-for-of moves these patterns into the loop body before they are
// lowered
for (const [a] of b) a;
for (const { a } of b) a;
for ([a] of b);
for (const { a, ...r } of b) a;
