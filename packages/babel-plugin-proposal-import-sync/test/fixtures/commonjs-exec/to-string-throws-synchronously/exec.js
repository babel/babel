const error = new Error("toString");
expect(() => import.sync({ toString() { throw error; } })).toThrow(error);
expect(() => import.sync(Symbol())).toThrow(TypeError);
