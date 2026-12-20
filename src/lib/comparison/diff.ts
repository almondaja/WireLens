/**
 * Capture comparison.
 *
 * Algorithm (documented):
 *  1. Strip the common prefix and common suffix (O(n)), so pure appends/prepends
 *     do not shift the alignment of the remaining bytes.
 *  2. Align the middle region with a Longest Common Subsequence (LCS) DP table.
 *     LCS handles insertions and deletions without misaligning bytes after the edit.
 *  3. If the middle region is too large for the DP table (> MAX_LCS_CELLS), fall
 *     back to positional comparison of the middle region and report it in `method`.
 *  4. Emit per-byte ops: `same`, `add` (only in B), `del` (only in A),
 *     `change` (paired del+add at the same alignment step).
 *
 * `similarity` = matched / max(lenA, lenB) * 100.
 */

export type DiffOpType = "same" | "add" | "del" | "change";

export interface DiffOp {
  type: DiffOpType;
  aIndex: number | null;
  bIndex: number | null;
  a: number | null;
  b: number | null;
}

export interface DiffStats {
  aLength: number;
  bLength: number;
  matched: number;
  added: number;
  removed: number;
  changed: number;
  totalDifferences: number;
  firstDifferingOffset: number | null;
  similarity: number;
}

export interface ComparisonResult {
  ops: DiffOp[];
  stats: DiffStats;
  method: "lcs" | "positional-fallback";
}

const MAX_LCS_CELLS = 4_000_000;

export function compareCaptures(a: Uint8Array, b: Uint8Array): ComparisonResult {
  const ops: DiffOp[] = [];
  const minLen = Math.min(a.length, b.length);
  let prefix = 0;
  while (prefix < minLen && a[prefix] === b[prefix]) prefix++;
  let suffix = 0;
  while (suffix < minLen - prefix && a[a.length - 1 - suffix] === b[b.length - 1 - suffix]) suffix++;

  for (let i = 0; i < prefix; i++) ops.push({ type: "same", aIndex: i, bIndex: i, a: a[i], b: b[i] });

  const aStart = prefix;
  const aEnd = a.length - suffix;
  const bStart = prefix;
  const bEnd = b.length - suffix;
  const aLen = aEnd - aStart;
  const bLen = bEnd - bStart;
  let method: ComparisonResult["method"] = "lcs";

  if (aLen > 0 || bLen > 0) {
    if (aLen * bLen > MAX_LCS_CELLS) {
      method = "positional-fallback";
      for (let k = 0; k < Math.max(aLen, bLen); k++) {
        const ai = aStart + k;
        const bi = bStart + k;
        if (k < aLen && k < bLen)
          ops.push(
            a[ai] === b[bi]
              ? { type: "same", aIndex: ai, bIndex: bi, a: a[ai], b: b[bi] }
              : { type: "change", aIndex: ai, bIndex: bi, a: a[ai], b: b[bi] },
          );
        else if (k < aLen) ops.push({ type: "del", aIndex: ai, bIndex: null, a: a[ai], b: null });
        else ops.push({ type: "add", aIndex: null, bIndex: bi, a: null, b: b[bi] });
      }
    } else {
      emitAligned(lcsDiff(a, aStart, aEnd, b, bStart, bEnd), ops);
    }
  }

  for (let k = 0; k < suffix; k++) {
    const ai = aEnd + k;
    const bi = bEnd + k;
    ops.push({ type: "same", aIndex: ai, bIndex: bi, a: a[ai], b: b[bi] });
  }

  return { ops, stats: computeStats(ops, a.length, b.length), method };
}

/** Pair consecutive del/add runs into `change` ops, keep other ops as-is. */
function emitAligned(lcsOps: DiffOp[], ops: DiffOp[]): void {
  let i = 0;
  while (i < lcsOps.length) {
    const op = lcsOps[i];
    if (op.type === "del") {
      const dels: DiffOp[] = [];
      while (i < lcsOps.length && lcsOps[i].type === "del") dels.push(lcsOps[i++]);
      const adds: DiffOp[] = [];
      while (i < lcsOps.length && lcsOps[i].type === "add") adds.push(lcsOps[i++]);
      const paired = Math.min(dels.length, adds.length);
      for (let k = 0; k < paired; k++)
        ops.push({ type: "change", aIndex: dels[k].aIndex, bIndex: adds[k].bIndex, a: dels[k].a, b: adds[k].b });
      for (let k = paired; k < dels.length; k++) ops.push(dels[k]);
      for (let k = paired; k < adds.length; k++) ops.push(adds[k]);
      continue;
    }
    if (op.type === "add") {
      while (i < lcsOps.length && lcsOps[i].type === "add") ops.push(lcsOps[i++]);
      continue;
    }
    ops.push(op);
    i++;
  }
}

function lcsDiff(a: Uint8Array, aStart: number, aEnd: number, b: Uint8Array, bStart: number, bEnd: number): DiffOp[] {
  const n = aEnd - aStart;
  const m = bEnd - bStart;
  const cols = m + 1;
  // dp[i][j] = LCS length of suffixes a[aStart+i..aEnd) and b[bStart+j..bEnd), stored flat.
  const dp = new Uint32Array((n + 1) * cols);
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i * cols + j] =
        a[aStart + i] === b[bStart + j]
          ? dp[(i + 1) * cols + j + 1] + 1
          : Math.max(dp[(i + 1) * cols + j], dp[i * cols + j + 1]);
    }
  }
  const ops: DiffOp[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[aStart + i] === b[bStart + j]) {
      ops.push({ type: "same", aIndex: aStart + i, bIndex: bStart + j, a: a[aStart + i], b: b[bStart + j] });
      i++;
      j++;
    } else if (dp[(i + 1) * cols + j] >= dp[i * cols + j + 1]) {
      ops.push({ type: "del", aIndex: aStart + i, bIndex: null, a: a[aStart + i], b: null });
      i++;
    } else {
      ops.push({ type: "add", aIndex: null, bIndex: bStart + j, a: null, b: b[bStart + j] });
      j++;
    }
  }
  while (i < n) ops.push({ type: "del", aIndex: aStart + i, bIndex: null, a: a[aStart + i++], b: null });
  while (j < m) ops.push({ type: "add", aIndex: null, bIndex: bStart + j, a: null, b: b[bStart + j++] });
  return ops;
}

function computeStats(ops: DiffOp[], aLength: number, bLength: number): DiffStats {
  let matched = 0;
  let added = 0;
  let removed = 0;
  let changed = 0;
  let firstDifferingOffset: number | null = null;
  for (const op of ops) {
    if (op.type === "same") {
      matched++;
      continue;
    }
    if (op.type === "add") added++;
    else if (op.type === "del") removed++;
    else changed++;
    const offset = op.aIndex ?? op.bIndex;
    if (firstDifferingOffset === null && offset !== null) firstDifferingOffset = offset;
  }
  const denominator = Math.max(aLength, bLength);
  return {
    aLength,
    bLength,
    matched,
    added,
    removed,
    changed,
    totalDifferences: added + removed + changed,
    firstDifferingOffset,
    similarity: denominator === 0 ? 100 : (matched / denominator) * 100,
  };
}

