/** Byte frequency distribution. */
export interface FrequencyEntry {
  value: number;
  count: number;
  /** Percentage of total bytes, 0..100. */
  percentage: number;
}

export interface FrequencyResult {
  entries: FrequencyEntry[];
  mostFrequent: FrequencyEntry[];
  leastFrequent: FrequencyEntry[];
  /** Number of distinct byte values present. */
  distinct: number;
  total: number;
}

export function byteFrequency(bytes: Uint8Array, topN = 8): FrequencyResult {
  const counts = new Uint32Array(256);
  for (const b of bytes) counts[b]++;
  const total = bytes.length;
  const entries: FrequencyEntry[] = [];
  for (let v = 0; v < 256; v++) {
    if (counts[v] > 0) entries.push({ value: v, count: counts[v], percentage: total ? (counts[v] / total) * 100 : 0 });
  }
  const byCountAsc = [...entries].sort((a, b) => a.count - b.count || a.value - b.value);
  const byCountDesc = [...entries].sort((a, b) => b.count - a.count || a.value - b.value);
  return {
    entries: byCountDesc,
    mostFrequent: byCountDesc.slice(0, topN),
    leastFrequent: byCountAsc.slice(0, topN),
    distinct: entries.length,
    total,
  };
}
