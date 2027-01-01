enum A { X = 42 }
const enum B { Y = A["X"] }

B.Y;
