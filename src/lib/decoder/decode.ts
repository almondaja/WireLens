/** Typed decoding of byte ranges. Uses DataView; never reads outside the buffer. */

export type DecoderType = "u8" | "i8" | "u16" | "i16" | "u32" | "i32" | "f32" | "f64" | "ascii" | "utf8" | "binary";
export type Endianness = "big" | "little";

export interface DecoderConfig {
  type: DecoderType;
  endian: Endianness;
  /** Starting byte offset. */
  offset: number;
  /** Number of bytes to read. For fixed-size numeric types this must match the type width. */
  length: number;
}

export const DECODER_WIDTHS: Record<DecoderType, number> = {
  u8: 1,
  i8: 1,
  u16: 2,
  i16: 2,
  u32: 4,
  i32: 4,
  f32: 4,
  f64: 8,
  ascii: 0,
  utf8: 0,
  binary: 0,
};

export const DECODER_LABELS: Record<DecoderType, string> = {
  u8: "Unsigned 8-bit integer",
  i8: "Signed 8-bit integer",
  u16: "Unsigned 16-bit integer",
  i16: "Signed 16-bit integer",
  u32: "Unsigned 32-bit integer",
  i32: "Signed 32-bit integer",
  f32: "Float32",
  f64: "Float64",
  ascii: "ASCII",
  utf8: "UTF-8",
  binary: "Binary",
};

export interface DecodeOk {
  ok: true;
  type: DecoderType;
  endian: Endianness;
  offset: number;
  length: number;
  /** Hex of the consumed bytes. */
  rawHex: string;
  /** Primary display value. */
  value: string;
  /** Optional numeric value for numeric types. */
  numeric?: number;
  explanation: string;
}

export interface DecodeError {
  ok: false;
  error: string;
}

export type DecodeResult = DecodeOk | DecodeError;

export function validateRange(bytes: Uint8Array, config: DecoderConfig): string | null {
  const { offset, length, type } = config;
  const width = DECODER_WIDTHS[type];
  if (!Number.isInteger(offset) || offset < 0) return "Starting offset must be a non-negative integer.";
  if (!Number.isInteger(length) || length < 1) return "Length must be at least 1 byte.";
  if (width > 0 && length !== width) return `${DECODER_LABELS[type]} reads exactly ${width} byte(s); length is ${length}.`;
  if (offset >= bytes.length) return `Offset ${offset} is past the end of the capture (${bytes.length} bytes).`;
  if (offset + length > bytes.length)
    return `Insufficient bytes: need ${length} byte(s) at offset ${offset}, but only ${bytes.length - offset} remain.`;
  return null;
}

export function decodeBytes(bytes: Uint8Array, config: DecoderConfig): DecodeResult {
  const rangeError = validateRange(bytes, config);
  if (rangeError) return { ok: false, error: rangeError };

  const { type, endian, offset, length } = config;
  const slice = bytes.subarray(offset, offset + length);
  const rawHex = Array.from(slice, (b) => b.toString(16).padStart(2, "0").toUpperCase()).join(" ");
  const little = endian === "little";

  const numericOut = (n: number, note: string): DecodeOk => ({
    ok: true,
    type,
    endian,
    offset,
    length,
    rawHex,
    value: typeof n === "number" && Number.isInteger(n) ? String(n) : String(n),
    numeric: n,
    explanation: note,
  });

  const view = new DataView(bytes.buffer, bytes.byteOffset + offset, length);

  switch (type) {
    case "u8":
      return numericOut(view.getUint8(0), "8-bit unsigned integer (0..255).");
    case "i8":
      return numericOut(view.getInt8(0), "8-bit two's complement signed integer (-128..127).");
    case "u16":
      return numericOut(view.getUint16(0, little), `16-bit unsigned integer, ${endian}-endian.`);
    case "i16":
      return numericOut(view.getInt16(0, little), `16-bit signed two's complement integer, ${endian}-endian.`);
    case "u32":
      return numericOut(view.getUint32(0, little), `32-bit unsigned integer, ${endian}-endian.`);
    case "i32":
      return numericOut(view.getInt32(0, little), `32-bit signed two's complement integer, ${endian}-endian.`);
    case "f32":
      return numericOut(view.getFloat32(0, little), `IEEE-754 single-precision float, ${endian}-endian.`);
    case "f64":
      return numericOut(view.getFloat64(0, little), `IEEE-754 double-precision float, ${endian}-endian.`);
    case "ascii": {
      let text = "";
      for (const b of slice) text += b >= 32 && b <= 126 ? String.fromCharCode(b) : ".";
      return {
        ok: true,
        type,
        endian,
        offset,
        length,
        rawHex,
        value: text,
        explanation: "Printable ASCII (0x20..0x7E); other bytes shown as '.'.",
      };
    }
    case "utf8": {
      let valid = true;
      let text: string;
      try {
        text = new TextDecoder("utf-8", { fatal: true }).decode(slice);
      } catch {
        valid = false;
        text = new TextDecoder("utf-8").decode(slice);
      }
      return {
        ok: true,
        type,
        endian,
        offset,
        length,
        rawHex,
        value: text,
        explanation: valid
          ? "Valid UTF-8 sequence."
          : "Not valid UTF-8 — shown with replacement characters (U+FFFD).",
      };
    }
    case "binary":
      return {
        ok: true,
        type,
        endian,
        offset,
        length,
        rawHex,
        value: Array.from(slice, (b) => b.toString(2).padStart(8, "0")).join(" "),
        explanation: "Each byte as 8 binary digits, MSB first.",
      };
  }
}
