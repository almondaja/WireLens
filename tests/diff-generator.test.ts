import { describe, expect, it } from "vitest";
import { compareCaptures } from "@/lib/comparison/diff";
import { generateBytes, mulberry32 } from "@/lib/generator";

describe("capture comparison", () => {
  it("reports identical captures as 100% similar", () => {
    const r = compareCaptures(Uint8Array.from([1, 2, 3]), Uint8Array.from([1, 2, 3]));
    expect(r.stats.totalDifferences).toBe(0);
    expect(r.stats.similarity).toBe(100);
    expect(r.stats.firstDifferingOffset).toBeNull();
  });

  it("detects changed bytes", () => {
    const r = compareCaptures(Uint8Array.from([1, 2, 3]), Uint8Array.from([1, 9, 3]));
    expect(r.stats.changed).toBe(1);
    expect(r.stats.firstDifferingOffset).toBe(1);
    expect(r.ops.filter((o) => o.type === "change")).toEqual([{ type: "change", aIndex: 1, bIndex: 1, a: 2, b: 9 }]);
  });

  it("aligns bytes after an insertion instead of shifting", () => {
    const r = compareCaptures(Uint8Array.from([0xaa, 0x01, 0x02, 0x7e]), Uint8Array.from([0xaa, 0x01, 0x00, 0x02, 0x7e]));
    expect(r.stats.added).toBe(1);
    expect(r.stats.changed).toBe(0);
    expect(r.stats.matched).toBe(4);
    expect(r.ops.find((o) => o.type === "add")).toMatchObject({ bIndex: 2, b: 0x00, aIndex: null });
    expect(r.ops.filter((o) => o.type === "same").map((o) => [o.aIndex, o.bIndex])).toEqual([
      [0, 0],
      [1, 1],
      [2, 3],
      [3, 4],
    ]);
  });

  it("handles different lengths (removals and pure appends)", () => {
    const del = compareCaptures(Uint8Array.from([1, 2, 3, 4]), Uint8Array.from([1, 4]));
    expect(del.stats.removed).toBe(2);
    expect(del.stats.matched).toBe(2);
    const append = compareCaptures(Uint8Array.from([1, 2]), Uint8Array.from([1, 2, 3, 4]));
    expect(append.stats.added).toBe(2);
    expect(append.stats.changed).toBe(0);
    expect(append.stats.similarity).toBe(50);
  });

  it("handles the sample pair differences", () => {
    const a = Uint8Array.from([0xaa, 0x55, 0x01, 0x10, 0x00, 0x1e, 0x00, 0x2d, 0x7e]);
    const b = Uint8Array.from([0xaa, 0x55, 0x01, 0x11, 0x00, 0x1e, 0x01, 0x2d, 0x00, 0x7e]);
    const r = compareCaptures(a, b);
    expect(r.stats.changed).toBe(2);
    expect(r.stats.added).toBe(1);
    expect(r.stats.removed).toBe(0);
    expect(r.stats.totalDifferences).toBe(3);
    expect(r.stats.firstDifferingOffset).toBe(3);
  });
});

describe("data generator", () => {
  it("generates deterministic random bytes from a seed", () => {
    const a = generateBytes({ mode: "random", length: 16, seed: 42 });
    const b = generateBytes({ mode: "random", length: 16, seed: 42 });
    expect(Array.from(a)).toEqual(Array.from(b));
    expect(a.length).toBe(16);
  });

  it("generates repeating and incrementing patterns", () => {
    expect(Array.from(generateBytes({ mode: "repeating", length: 5, pattern: Uint8Array.from([0xaa, 0x55]) }))).toEqual([
      0xaa, 0x55, 0xaa, 0x55, 0xaa,
    ]);
    expect(Array.from(generateBytes({ mode: "incrementing", length: 4, start: 0xfe }))).toEqual([0xfe, 0xff, 0x00, 0x01]);
  });

  it("is roughly uniform over a large sample", () => {
    const rand = mulberry32(7);
    let sum = 0;
    for (let i = 0; i < 1000; i++) sum += rand();
    expect(sum / 1000).toBeGreaterThan(0.4);
    expect(sum / 1000).toBeLessThan(0.6);
  });
});
