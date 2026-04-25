export interface Rng {
  next(): number;
  int(minInclusive: number, maxExclusive: number): number;
  pick<T>(items: readonly T[]): T;
}

export const mulberry32 = (seed: number): Rng => {
  let state = seed >>> 0;
  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (minInclusive, maxExclusive) =>
      Math.floor(next() * (maxExclusive - minInclusive)) + minInclusive,
    pick: (items) => items[Math.floor(next() * items.length)]!,
  };
};

export const randomSeed = (): number =>
  (Math.random() * 0x100000000) >>> 0;
