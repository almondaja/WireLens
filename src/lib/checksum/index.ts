/**
 * Checksum algorithms. Each documents its parameters and byte ordering.
 * All functions return unsigned integers.
 */

export interface ChecksumResult {
  id: string;
  label: string;
  /** Formatted value, e.g. "0x4B37". */
  hex: string;
  decimal: number;
  /** Wire order note (which byte goes first when transmitted). */
  note: string;
}

/** XOR of all bytes. */
export function xor8(bytes: Uint8Array): number {
  let x = 0;
  for (const b of bytes) x ^= b;
  return x & 0xff;
}

/** Sum of all bytes modulo 256. */
export function sum8(bytes: Uint8Array): number {
  let s = 0;
  for (const b of bytes) s = (s + b) & 0xff;
  return s;
}

/** Two's complement of the byte sum: (-sum) mod 256, i.e. sum8(bytes) + value === 0 (mod 256). */
export function twosComplement8(bytes: Uint8Array): number {
  return (0x100 - sum8(bytes)) & 0xff;
}

/**
 * CRC-8 (CRC-8/SMBUS parameters): width=8, poly=0x07, init=0x00, refin=false, refout=false, xorout=0x00.
 */
export function crc8(bytes: Uint8Array): number {
  let crc = 0x00;
  for (const b of bytes) {
    crc ^= b;
    for (let i = 0; i < 8; i++) crc = crc & 0x80 ? ((crc << 1) ^ 0x07) & 0xff : (crc << 1) & 0xff;
  }
  return crc & 0xff;
}

/**
 * CRC-16/MODBUS: width=16, poly=0x8005 (reflected 0xA001), init=0xFFFF, refin=true, refout=true, xorout=0x0000.
 * Wire order: low byte first (little-endian) unless stated otherwise by the protocol.
 */
export function crc16Modbus(bytes: Uint8Array): number {
  let crc = 0xffff;
  for (const b of bytes) {
    crc ^= b;
    for (let i = 0; i < 8; i++) crc = crc & 1 ? (crc >>> 1) ^ 0xa001 : crc >>> 1;
  }
  return crc & 0xffff;
}

/**
 * CRC-16/CCITT-FALSE: width=16, poly=0x1021, init=0xFFFF, refin=false, refout=false, xorout=0x0000.
 * Wire order: high byte first (big-endian).
 */
export function crc16CcittFalse(bytes: Uint8Array): number {
  let crc = 0xffff;
  for (const b of bytes) {
    crc ^= b << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc & 0xffff;
}

/** CRC-32/ISO-HDLC (zlib/gzip/PNG): width=32, poly=0x04C11DB7 (reflected 0xEDB88320), init=0xFFFFFFFF, refin=true, refout=true, xorout=0xFFFFFFFF. */
export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const b of bytes) {
    crc ^= b;
    for (let i = 0; i < 8; i++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function fmt(value: number, digits: number): string {
  return "0x" + value.toString(16).toUpperCase().padStart(digits, "0");
}

export function computeChecksums(bytes: Uint8Array): ChecksumResult[] {
  const values: Array<[string, string, number, number, string]> = [
    ["xor", "XOR (8-bit)", xor8(bytes), 2, "Single byte, no byte order."],
    ["sum", "SUM mod 256", sum8(bytes), 2, "Single byte, no byte order."],
    ["twos", "Two's complement (8-bit)", twosComplement8(bytes), 2, "Single byte; sum + checksum = 0x00 mod 256."],
    ["crc8", "CRC-8 (poly 0x07, init 0x00)", crc8(bytes), 2, "Single byte."],
    ["crc16-modbus", "CRC-16/MODBUS", crc16Modbus(bytes), 4, "Transmitted low byte first."],
    ["crc16-ccitt", "CRC-16/CCITT-FALSE", crc16CcittFalse(bytes), 4, "Transmitted high byte first."],
    ["crc32", "CRC-32", crc32(bytes), 8, "Transmitted big-endian (as 0x12345678)."],
  ];
  return values.map(([id, label, value, digits, note]) => ({
    id,
    label,
    hex: fmt(value, digits),
    decimal: value,
    note,
  }));
}

/** Appends a checksum as raw bytes in wire order (helper for test vectors / export). */
export function crc16ModbusBytes(bytes: Uint8Array): [number, number] {
  const crc = crc16Modbus(bytes);
  return [crc & 0xff, (crc >>> 8) & 0xff];
}
