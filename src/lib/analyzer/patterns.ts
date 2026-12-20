/** Repeated byte runs and repeated sequence detection. */

export interface RunResult {
  value: number;
  /** Byte offset where the run starts. */
  offset: number;
  /** Number of consecutive identical bytes. */
  length: number;
}

/** Consecutive identical bytes (length >= 2). */
export function findRuns(bytes: Uint8Array, minLength = 2): RunResult[] {
  const runs: RunResult[] = [];
  let start = 0;
  for (let i = 1; i <= bytes.length; i++) {
    if (i === bytes.length || bytes[i] !== bytes[start]) {
      const length = i - start;
      if (length >= minLength) runs.push({ value: bytes[start], offset: start, length });
      start = i;
    }
  }
  return runs;
}

export interface SequenceMatch {
  /** Lowercase hex of the pattern, e.g. "7b01". */
  pattern: string;
  length: number;
  /** Overlapping occurrence count (>= 2). */
  count: number;
  /** Starting offsets, capped to `maxPositions`. */
  positions: number[];
  /** count / total possible windows * 100. */
  percentage: number;
}

export interface SequenceResult {
  length: number;
  matches: SequenceMatch[];
  totalWindows: number;
}

/**
 * Detection method: **overlapping** window scan.
 * For a pattern length L, every offset 0..n-L is hashed into a map keyed by the
 * L-byte window. Windows occurring 2+ times are reported. Overlapping matches
 * are counted separately (e.g. "AA AA AA" with L=2 yields "AAAA" twice at 0 and 1).
 * Longest windows are evaluated independently per requested length.
 */
export function findRepeatedSequences(bytes: Uint8Array, length: number, maxPositions = 20): SequenceResult {
  const n = bytes.length;
  const totalWindows = Math.max(0, n - length + 1);
  if (length < 1 || totalWindows < 2) return { length, matches: [], totalWindows };

  // Key = pattern bytes packed into a string of chars 0..255 (safe for any L).
  const map = new Map<string, number[]>();
  for (let i = 0; i < totalWindows; i++) {
    let key = "";
    for (let k = 0; k < length; k++) key += String.fromCharCode(bytes[i + k]);
    const list = map.get(key);
    if (list) list.push(i);
    else map.set(key, [i]);
  }

  const matches: SequenceMatch[] = [];
  for (const [key, positions] of map) {
    if (positions.length < 2) continue;
    const pattern = Array.from(key, (c) => c.charCodeAt(0).toString(16).padStart(2, "0")).join("");
    matches.push({
      pattern,
      length,
      count: positions.length,
      positions: positions.slice(0, maxPositions),
      percentage: (positions.length / totalWindows) * 100,
    });
  }
  matches.sort((a, b) => b.count - a.count || a.pattern.localeCompare(b.pattern));
  return { length, matches, totalWindows };
}
