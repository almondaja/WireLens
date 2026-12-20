import { describe, expect, it } from "vitest";
import { parseHex } from "@/lib/parser/hex";
import { toAscii, toBinary, toDecimal, toHex, toUtf8 } from "@/lib/format";
import { parseImportedFile } from "@/lib/import";
import { buildExport } from "@/lib/export";

function bytesOf(...values: number[]): Uint8Array {
  return Uint8Array.from(values);
}

describe("HEX parsing", () => {
  it("parses space separated HEX", () => {
    const r = parseHex("7B 01 02");
    expect(r.ok).toBe(true);
    if (r.ok) expect(Array.from(r.bytes)).toEqual([0x7b, 0x01, 0x02]);
  });

  it("parses colon, dash, comma and newline separators", () => {
    for (const input of ["7B:01:02", "7B-01-02", "7B,01,02", "7B\n01\n02", "7B\t01 02"]) {
      const r = parseHex(input);
      expect(r.ok, input).toBe(true);
      if (r.ok) expect(Array.from(r.bytes)).toEqual([0x7b, 0x01, 0x02]);
    }
  });

  it("parses contiguous HEX and 0x prefixes", () => {
    const contiguous = parseHex("7B010203");
    expect(contiguous.ok && Array.from(contiguous.bytes)).toEqual([0x7b, 1, 2, 3]);
    const prefixed = parseHex("0x7B 0x01 0x02");
    expect(prefixed.ok && Array.from(prefixed.bytes)).toEqual([0x7b, 1, 2]);
  });

  it("accepts single-digit separated tokens as bytes", () => {
    const r = parseHex("F 0A");
    expect(r.ok && Array.from(r.bytes)).toEqual([0x0f, 0x0a]);
  });

  it("rejects empty input", () => {
    const r = parseHex("   ");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/empty/i);
  });

  it("rejects odd-length contiguous HEX", () => {
    const r = parseHex("7B010");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/odd/i);
  });

  it("rejects invalid characters with a position", () => {
    const r = parseHex("7B ZZ");
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error).toMatch(/Invalid character/i);
      expect(r.position).toBe(4);
    }
  });

  it("rejects oversized tokens and bad 0x prefixes", () => {
    expect(parseHex("7B0 1").ok).toBe(false); // 3-digit contiguous token
    expect(parseHex("0x7B01").ok).toBe(false); // more than 2 digits after 0x
    expect(parseHex("0x").ok).toBe(false);
  });
});

describe("formatting", () => {
  it("formats the 0x7B test vector", () => {
    const b = bytesOf(0x7b);
    expect(toDecimal(b)).toBe("123");
    expect(toBinary(b)).toBe("01111011");
    expect(toAscii(b)).toBe("{");
    expect(toHex(b)).toBe("7B");
    expect(toHex(b, ":")).toBe("7B");
    expect(toHex(b, " ", false)).toBe("7b");
  });

  it("formats Hello as ASCII", () => {
    const b = bytesOf(0x48, 0x65, 0x6c, 0x6c, 0x6f);
    expect(toAscii(b)).toBe("Hello");
    expect(toHex(b)).toBe("48 65 6C 6C 6F");
  });

  it("replaces non-printable ASCII with a dot", () => {
    expect(toAscii(bytesOf(0x00, 0x41, 0xff))).toBe(".A.");
  });

  it("decodes UTF-8 and flags invalid sequences", () => {
    const ok = toUtf8(bytesOf(0xc3, 0xa9)); // é
    expect(ok.valid).toBe(true);
    expect(ok.text).toBe("é");
    const bad = toUtf8(bytesOf(0xff, 0xfe));
    expect(bad.valid).toBe(false);
  });
});

describe("file import", () => {
  it("reads binary files verbatim", () => {
    const buf = bytesOf(0x00, 0xff, 0x10).buffer;
    const r = parseImportedFile("capture.bin", buf);
    expect(r.ok && Array.from(r.bytes)).toEqual([0x00, 0xff, 0x10]);
  });

  it("parses HEX text files", () => {
    const buf = new TextEncoder().encode("48 65 6C 6C 6F").buffer;
    const r = parseImportedFile("message.hex", buf);
    expect(r.ok && Array.from(r.bytes)).toEqual([0x48, 0x65, 0x6c, 0x6c, 0x6f]);
  });

  it("rejects empty files and invalid HEX text", () => {
    expect(parseImportedFile("empty.bin", new ArrayBuffer(0)).ok).toBe(false);
    const bad = new TextEncoder().encode("not hex at all").buffer;
    expect(parseImportedFile("bad.txt", bad).ok).toBe(false);
  });

  it("rejects non UTF-8 text files with guidance", () => {
    const r = parseImportedFile("weird.txt", bytesOf(0xff, 0xfe).buffer);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/\.bin/);
  });
});

describe("export generation", () => {
  const b = bytesOf(0x48, 0x69);
  it("builds hex, txt, csv, json and bin exports", () => {
    expect(buildExport(b, "hex").content).toBe("48 69");
    expect(buildExport(b, "txt").content).toBe("Hi");
    const csv = buildExport(b, "csv").content as string;
    expect(csv.split("\n")[0]).toBe("offset,hex,decimal,binary,ascii");
    expect(csv.split("\n")[1]).toBe('0,48,72,01001000,"H"');
    const json = JSON.parse(buildExport(b, "json").content as string);
    expect(json.byteCount).toBe(2);
    expect(json.hex).toBe("48 69");
    const bin = buildExport(b, "bin");
    expect(bin.content).toBeInstanceOf(Uint8Array);
    expect(bin.mime).toBe("application/octet-stream");
  });
});
