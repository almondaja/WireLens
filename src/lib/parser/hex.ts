/**
 * HEX input parser. Pure, React-free.
 *
 * Accepted inputs:
 *   7B 01 02 | 7B:01:02 | 7B-01-02 | 7B,01,02 | 7B010203
 *   0x7B 0x01 0x02 | newline separated | tabs
 *
 * Rules (deliberately strict — never silently drop data):
 *   - Separated tokens may be 1-2 hex digits (a lone digit is read as a byte, e.g. "F" -> 0x0F).
 *   - A contiguous run of hex digits (no separators) must have even length.
 *   - Any non-hex character outside the accepted separators is an error with its position.
 *   - `0x` / `0X` prefix is only valid at the start of a token.
 */

export interface ParseSuccess {
  ok: true;
  bytes: Uint8Array;
  warnings: string[];
}

export interface ParseFailure {
  ok: false;
  error: string;
  /** 1-based character position of the offending input, when known. */
  position?: number;
}

export type ParseResult = ParseSuccess | ParseFailure;

const SEPARATOR = /[\s,;:\-]+/;

export function parseHex(input: string): ParseResult {
  const warnings: string[] = [];
  if (input.trim() === "") return { ok: false, error: "Input is empty. Paste HEX bytes, e.g. 7B 01 02." };

  const out: number[] = [];
  // Split keeps separators so we know whether tokens were contiguous.
  const parts = input.split(/([\s,;:\-]+)/);
  let offset = 0; // position in original input

  for (const part of parts) {
    const partStart = offset;
    offset += part.length;
    if (part === "" || SEPARATOR.test(part)) continue;

    let token = part;
    if (/^0[xX]/.test(token)) {
      token = token.slice(2);
      if (token.length === 0) {
        return { ok: false, error: `Incomplete byte "${part}" at position ${partStart + 1}.`, position: partStart + 1 };
      }
      if (token.length > 2) {
        return {
          ok: false,
          error: `Token "${part}" has more than two digits after 0x at position ${partStart + 1}.`,
          position: partStart + 1,
        };
      }
    }

    if (!/^[0-9a-fA-F]+$/.test(token)) {
      const bad = [...token].findIndex((c) => !/[0-9a-fA-F]/.test(c));
      const pos = partStart + (part.length - token.length) + bad + 1;
      return {
        ok: false,
        error: `Invalid character "${token[bad] ?? part}" at position ${pos}. Only 0-9, A-F and separators are allowed.`,
        position: pos,
      };
    }

    if (token.length <= 2) {
      out.push(parseInt(token, 16));
      continue;
    }
    if (token.length % 2 !== 0) {
      return {
        ok: false,
        error: `Odd number of hex digits (${token.length}) in "${part}". A byte needs two digits, or separate single-digit bytes with spaces (e.g. "F 0A").`,
        position: partStart + 1,
      };
    }
    for (let i = 0; i < token.length; i += 2) out.push(parseInt(token.slice(i, i + 2), 16));
  }

  if (out.length === 0) return { ok: false, error: "No HEX bytes found in input." };
  if (out.length > 1_000_000) warnings.push(`Large input: ${out.length.toLocaleString()} bytes. Analysis may take a moment.`);
  return { ok: true, bytes: Uint8Array.from(out), warnings };
}

/** Parse any Uint8Array out of a raw text file body. Throws with a clear message on failure. */
export function parseHexOrThrow(input: string): Uint8Array {
  const result = parseHex(input);
  if (!result.ok) throw new Error(result.error);
  return result.bytes;
}
