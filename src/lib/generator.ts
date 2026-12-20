/** Deterministic-capable data generator. */

export type GeneratorMode = "random" | "repeating" | "incrementing";

export interface GeneratorOptions {
  mode: GeneratorMode;
  length: number;
  /** Pattern bytes for "repeating" mode. */
  pattern?: Uint8Array;
  /** Start value for "incrementing" mode (0..255). */
  start?: number;
  /** Optional seed for reproducible "random" output (mulberry32). */
  seed?: number;
}

export function generateBytes(options: GeneratorOptions): Uint8Array {
  const length = Math.max(0, Math.min(1_048_576, Math.floor(options.length)));
  const out = new Uint8Array(length);
  switch (options.mode) {
    case "random": {
      const rand = mulberry32(options.seed ?? (Date.now() & 0xffffffff));
      for (let i = 0; i < length; i++) out[i] = Math.floor(rand() * 256);
      return out;
    }
    case "repeating": {
      const pattern = options.pattern && options.pattern.length > 0 ? options.pattern : Uint8Array.from([0xaa, 0x55]);
      for (let i = 0; i < length; i++) out[i] = pattern[i % pattern.length];
      return out;
    }
    case "incrementing": {
      const start = (options.start ?? 0) & 0xff;
      for (let i = 0; i < length; i++) out[i] = (start + i) & 0xff;
      return out;
    }
  }
}

/** Small deterministic PRNG so generated samples can be reproduced. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
