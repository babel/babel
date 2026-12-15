const circleSet = new Set();
let depth = 0;

// Whether `Object.prototype` has enumerable properties, e.g. added by a
// polyfill. It is checked on every `cloneDeep` call, since every prototype
// chain other than `null`'s ends with `Object.prototype`.
let objectPrototypeHasKeys = false;

// The prototypes found to have no enumerable properties, except the ones
// of `Object.prototype`: Babel assumes that they are not modified later,
// like built-in prototypes.
const plainPrototypes = new WeakSet<object>();

// Any enumerable property of `object` or of its prototypes
function hasEnumerableKeys(object: object): boolean {
  // eslint-disable-next-line guard-for-in
  for (const _ in object) return true;
  return false;
}

function hasInheritedKeys(value: object): boolean {
  if (objectPrototypeHasKeys) return true;
  const proto = Object.getPrototypeOf(value);
  if (
    proto === Object.prototype ||
    proto === null ||
    plainPrototypes.has(proto)
  ) {
    return false;
  }
  if (hasEnumerableKeys(proto)) return true;
  plainPrototypes.add(proto);
  return false;
}

function cloneProperty(
  value: any,
  key: string,
  cache: Map<any, any>,
  allowCircle: boolean,
): any {
  const property = value[key];
  return typeof property !== "object"
    ? property
    : deepClone(
        property,
        cache,
        allowCircle ||
          key === "leadingComments" ||
          key === "innerComments" ||
          key === "trailingComments" ||
          key === "extra",
      );
}

// https://github.com/babel/babel/pull/14583#discussion_r882828856
function deepClone(
  value: any,
  cache: Map<any, any>,
  allowCircle: boolean,
): any {
  if (value !== null) {
    if (allowCircle) {
      if (cache.has(value)) return cache.get(value);
    } else if (++depth > 250) {
      if (circleSet.has(value)) {
        depth = 0;
        circleSet.clear();
        throw new Error("Babel-deepClone: Cycles are not allowed in AST");
      }
      circleSet.add(value);
    }
    let cloned: any;
    if (Array.isArray(value)) {
      cloned = new Array(value.length);
      if (allowCircle) cache.set(value, cloned);
      for (let i = 0; i < value.length; i++) {
        cloned[i] =
          typeof value[i] !== "object"
            ? value[i]
            : deepClone(value[i], cache, allowCircle);
      }
    } else {
      cloned = {};
      if (allowCircle) cache.set(value, cloned);
      if (hasInheritedKeys(value)) {
        for (const key of Object.keys(value)) {
          cloned[key] = cloneProperty(value, key, cache, allowCircle);
        }
      } else {
        // Perf: Without inherited keys, `for...in` lists the keys
        // `Object.keys` would return, without allocating an array.
        // eslint-disable-next-line guard-for-in
        for (const key in value) {
          cloned[key] = cloneProperty(value, key, cache, allowCircle);
        }
      }
    }
    if (!allowCircle) {
      if (depth-- > 250) circleSet.delete(value);
    }
    return cloned;
  }
  return value;
}

export default function <T>(value: T): T {
  if (typeof value !== "object") return value;

  if (!process.env.IS_PUBLISH && depth > 0) {
    throw new Error("depth > 0");
  }
  objectPrototypeHasKeys = hasEnumerableKeys(Object.prototype);
  return deepClone(value, new Map(), false);
}
