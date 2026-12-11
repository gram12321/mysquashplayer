/** A local stream is recreated from saved state for each pure world operation. */
export function createRandom(seed: number) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new Error('Random seed must be an unsigned 32-bit integer.');
  }
  let state = seed === 0 ? 0x6d2b79f5 : seed >>> 0;
  return {
    next(): number {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      state >>>= 0;
      return state / 0x100000000;
    },
    getState(): number { return state; },
  };
}

export type RandomStream = ReturnType<typeof createRandom>;

export function randomInteger(random: RandomStream, min: number, max: number): number {
  return min + Math.floor(random.next() * (max - min + 1));
}
