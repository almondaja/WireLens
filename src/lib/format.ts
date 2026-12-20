/** Rendering helpers for byte arrays. Pure, React-free. */

export function hexByte(value: number, upper = true): string {
  const s = value.toString(16).padStart(2, "0");
  return upper ? s.toUpperCase() : s;
}

export function toHex(bytes: Uint8Array, separator = " ", upper = true): string {
  return Array.from(bytes, (b) => hexByte(b, upper)).join(separator);
}

export function toDecimal(bytes: Uint8Array, separator = " "): string {
  return Array.from(bytes).join(separator);
}

export function toBinary(bytes: Uint8Array, separator = " "): string {
  return Array.from(bytes, (b) => b.toString(2).padStart(8, "0")).join(separator);
}

/** Printable ASCII view: 0x20..0x7E kept, everything else becomes ".". */
export function toAscii(bytes: Uint8Array): string {
  let out = "";
  for (const b of bytes) out += b >= 32 && b <= 126 ? String.fromCharCode(b) : ".";
  return out;
}

export function asciiChar(value: number): string {
  return value >= 32 && value <= 126 ? String.fromCharCode(value) : ".";
}

export interface Utf8Result {
  valid: boolean;
  text: string;
}

/** Strict UTF-8 decode. `valid: false` means the bytes are not valid UTF-8 (text is a replacement-char view). */
export function toUtf8(bytes: Uint8Array): Utf8Result {
  try {
    return { valid: true, text: new TextDecoder("utf-8", { fatal: true }).decode(bytes) };
  } catch {
    return { valid: false, text: new TextDecoder("utf-8").decode(bytes) };
  }
}
