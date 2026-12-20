/** Shannon entropy of the byte distribution, in bits per byte (0..8). */

export interface EntropyResult {
  bits: number;
  maxBits: number;
  /** 0..1 ratio of observed bits to 8. */
  normalized: number;
  interpretation: string;
}

export function shannonEntropy(bytes: Uint8Array): EntropyResult {
  if (bytes.length === 0) {
    return { bits: 0, maxBits: 8, normalized: 0, interpretation: "No data." };
  }
  const counts = new Uint32Array(256);
  for (const b of bytes) counts[b]++;
  const n = bytes.length;
  let bits = 0;
  for (let v = 0; v < 256; v++) {
    const c = counts[v];
    if (c === 0) continue;
    const p = c / n;
    bits -= p * Math.log2(p);
  }
  return { bits, maxBits: 8, normalized: bits / 8, interpretation: interpretEntropy(bits, n) };
}

function interpretEntropy(bits: number, n: number): string {
  if (n < 8) return "Too few bytes for a meaningful entropy estimate.";
  if (bits < 1.5) return "Very low diversity — highly repetitive or constant data.";
  if (bits < 3) return "Low entropy — structured data with a small alphabet (e.g. text, counters, flags).";
  if (bits < 5) return "Moderate entropy — mixed structure, common in framed protocols with headers and payloads.";
  if (bits < 7) return "High entropy — dense or compressed-looking data.";
  return "Very high entropy (~uniform) — consistent with random or compressed/encrypted payloads.";
}

export const ENTROPY_CAVEAT =
  "Entropy measures byte diversity only. It cannot identify encryption, compression, or a communication protocol by itself.";
