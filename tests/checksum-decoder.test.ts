import { describe, expect, it } from "vitest";
import {
  computeChecksums,
  crc16CcittFalse,
  crc16Modbus,
  crc32,
  crc8,
  sum8,
  twosComplement8,
  xor8,
} from "@/lib/checksum";
import { decodeBytes } from "@/lib/decoder/decode";

const ASCII_DIGITS = new TextEncoder().encode("123456789"); // 31..39 checksum test vector

describe("checksums", () => {
  it("computes XOR, SUM and two's complement", () => {
    expect(xor8(Uint8Array.from([0x01, 0x02, 0x03]))).toBe(0x00);
    expect(sum8(Uint8Array.from([0xff, 0xff]))).toBe(0xfe);
    const b = Uint8Array.from([0x01, 0x02]);
    expect(twosComplement8(b)).toBe(0xfd);
    expect((sum8(b) + twosComplement8(b)) & 0xff).toBe(0);
  });

  it('matches CRC-8/SMBUS check vector 0xF4 for "123456789"', () => {
    expect(crc8(ASCII_DIGITS)).toBe(0xf4);
  });

  it('matches CRC-16/MODBUS check vector 0x4B37 for "123456789"', () => {
    expect(crc16Modbus(ASCII_DIGITS)).toBe(0x4b37);
  });

  it('matches CRC-16/CCITT-FALSE check vector 0x29B1 for "123456789"', () => {
    expect(crc16CcittFalse(ASCII_DIGITS)).toBe(0x29b1);
  });

  it('matches CRC-32 check vector 0xCBF43926 for "123456789"', () => {
    expect(crc32(ASCII_DIGITS)).toBe(0xcbf43926);
  });

  it("formats all seven checksum results", () => {
    const results = computeChecksums(ASCII_DIGITS);
    expect(results).toHaveLength(7);
    expect(results.find((r) => r.id === "crc16-modbus")?.hex).toBe("0x4B37");
  });
});

describe("decoder", () => {
  const bytes = Uint8Array.from([0x01, 0x02, 0x03, 0x04, 0x7b]);

  it("decodes unsigned and signed 8-bit integers", () => {
    const u8 = decodeBytes(Uint8Array.from([0xff]), { type: "u8", endian: "big", offset: 0, length: 1 });
    expect(u8.ok && u8.value).toBe("255");
    const i8 = decodeBytes(Uint8Array.from([0xff]), { type: "i8", endian: "big", offset: 0, length: 1 });
    expect(i8.ok && i8.numeric).toBe(-1);
  });

  it("honours endianness for 16-bit values", () => {
    const b = Uint8Array.from([0x01, 0x02]);
    const big = decodeBytes(b, { type: "u16", endian: "big", offset: 0, length: 2 });
    const little = decodeBytes(b, { type: "u16", endian: "little", offset: 0, length: 2 });
    expect(big.ok && big.numeric).toBe(0x0102);
    expect(little.ok && little.numeric).toBe(0x0201);
  });

  it("decodes 32-bit signed integers and floats", () => {
    const i32 = decodeBytes(Uint8Array.from([0xff, 0xff, 0xff, 0xfe]), { type: "i32", endian: "big", offset: 0, length: 4 });
    expect(i32.ok && i32.numeric).toBe(-2);
    const f32 = decodeBytes(Uint8Array.from([0x3f, 0x80, 0x00, 0x00]), { type: "f32", endian: "big", offset: 0, length: 4 });
    expect(f32.ok && f32.numeric).toBe(1);
    const f64 = decodeBytes(Uint8Array.from([0x3f, 0xf0, 0, 0, 0, 0, 0, 0]), { type: "f64", endian: "big", offset: 0, length: 8 });
    expect(f64.ok && f64.numeric).toBe(1);
  });

  it("decodes ASCII, UTF-8 and binary ranges", () => {
    const ascii = decodeBytes(bytes, { type: "ascii", endian: "big", offset: 4, length: 1 });
    expect(ascii.ok && ascii.value).toBe("{");
    const utf8 = decodeBytes(Uint8Array.from([0x48, 0x69]), { type: "utf8", endian: "big", offset: 0, length: 2 });
    expect(utf8.ok && utf8.value).toBe("Hi");
    const bin = decodeBytes(Uint8Array.from([0x7b]), { type: "binary", endian: "big", offset: 0, length: 1 });
    expect(bin.ok && bin.value).toBe("01111011");
  });

  it("rejects out-of-range and insufficient reads", () => {
    expect(decodeBytes(bytes, { type: "u8", endian: "big", offset: 9, length: 1 }).ok).toBe(false);
    const short = decodeBytes(bytes, { type: "u32", endian: "big", offset: 3, length: 4 });
    expect(short.ok).toBe(false);
    if (!short.ok) expect(short.error).toMatch(/Insufficient/);
    expect(decodeBytes(bytes, { type: "u16", endian: "big", offset: 0, length: 1 }).ok).toBe(false);
  });
});
