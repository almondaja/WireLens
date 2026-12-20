import { describe, expect, it } from "vitest";
import { byteFrequency } from "@/lib/analyzer/frequency";
import { shannonEntropy } from "@/lib/analyzer/entropy";
import { findRepeatedSequences, findRuns } from "@/lib/analyzer/patterns";

describe("byte frequency", () => {
  it("counts bytes and percentages", () => {
    const f = byteFrequency(Uint8Array.from([0x7b, 0x7b, 0x01, 0x02]));
    expect(f.total).toBe(4);
    expect(f.distinct).toBe(3);
    expect(f.mostFrequent[0]).toMatchObject({ value: 0x7b, count: 2 });
    expect(f.mostFrequent[0].percentage).toBeCloseTo(50);
    expect(
      f.leastFrequent
        .slice(0, 2)
        .map((e) => e.value)
        .sort((a, b) => a - b),
    ).toEqual([0x01, 0x02]);
  });
});

describe("repeated byte detection", () => {
  it("finds consecutive identical runs", () => {
    const runs = findRuns(Uint8Array.from([0x7b, 0x7b, 0x7b, 0x7b, 1, 2, 2]));
    expect(runs).toEqual([
      { value: 0x7b, offset: 0, length: 4 },
      { value: 2, offset: 5, length: 2 },
    ]);
  });

  it("reports no runs for distinct bytes", () => {
    expect(findRuns(Uint8Array.from([1, 2, 3]))).toEqual([]);
  });
});

describe("sequence detection", () => {
  it("counts overlapping matches at every offset", () => {
    const r = findRepeatedSequences(Uint8Array.from([0xaa, 0xaa, 0xaa]), 2);
    const m = r.matches.find((x) => x.pattern === "aaaa");
    expect(m?.count).toBe(2);
    expect(m?.positions).toEqual([0, 1]);
  });

  it("finds repeated 3-byte sequences with percentage", () => {
    const bytes = Uint8Array.from([1, 2, 3, 9, 1, 2, 3]);
    const r = findRepeatedSequences(bytes, 3);
    const m = r.matches.find((x) => x.pattern === "010203");
    expect(m?.count).toBe(2);
    expect(m?.positions).toEqual([0, 4]);
    expect(r.totalWindows).toBe(5);
    expect(m?.percentage).toBeCloseTo(40);
  });

  it("handles pattern length longer than data", () => {
    expect(findRepeatedSequences(Uint8Array.from([1, 2]), 4).matches).toEqual([]);
  });
});

describe("Shannon entropy", () => {
  it("is 0 for a constant stream", () => {
    expect(shannonEntropy(Uint8Array.from([7, 7, 7, 7])).bits).toBeCloseTo(0);
  });

  it("is 1 bit for an even two-symbol stream", () => {
    expect(shannonEntropy(Uint8Array.from([0, 1, 0, 1])).bits).toBeCloseTo(1);
  });

  it("is 8 bits for a uniform 0..255 block", () => {
    const all = Uint8Array.from({ length: 256 }, (_, i) => i);
    expect(shannonEntropy(all).bits).toBeCloseTo(8, 5);
  });

  it("handles empty input", () => {
    expect(shannonEntropy(new Uint8Array(0)).bits).toBe(0);
  });
});
