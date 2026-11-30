// A seeded generator (mulberry32). Every screenshot scene and every particle uses one of these, so
// the same seed always produces the same frame. The live game seeds it from the clock once at boot.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number in [low, high), handy for particle bursts. */
export function range(random, low, high) {
  return low + random() * (high - low);
}
