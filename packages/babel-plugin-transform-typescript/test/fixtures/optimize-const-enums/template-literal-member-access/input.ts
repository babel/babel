enum A { "a-b" = "hello" }
const enum B { Y = A[`a\x2db`] }

const y = B[`Y`];
