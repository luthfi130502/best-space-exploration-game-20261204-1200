// A small seeded random number generator (xorshift32): the same seed gives the
// same star system, which is what makes the screenshot scenes repeatable.

export function createRandom(seed) {
  let a = (seed | 0) || 0x9e3779b9;
  return function random() {
    a ^= a << 13;
    a ^= a >>> 17;
    a ^= a << 5;
    return ((a >>> 0) / 4294967296);
  };
}

/** A value in [min, max) from the seeded generator. */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** One element of an array, picked by the seeded generator. */
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}
