import { parseHex } from "./parser/hex";

/** HEX Converter helpers: parse alternative textual formats into bytes. */

export type ConvertSource = "hex" | "decimal" | "binary" | "ascii";

export type ConvertResult = { ok: true; bytes: Uint8Array } | { ok: false; error: string };

export function convertToBytes(source: ConvertSource, input: string): ConvertResult {
  if (input.trim() === "") return { ok: false, error: "Input is empty." };
  switch (source) {
    case "hex": {
      // Re-use the main parser through a dynamic import-free reference.
      return hexParse(input);
    }
    case "decimal": {
      const tokens = input.trim().split(/[\s,;]+/).filter(Boolean);
      const out: number[] = [];
      for (const t of tokens) {
        if (!/^\d+$/.test(t)) return { ok: false, error: `"${t}" is not a decimal byte (0-255).` };
        const n = Number(t);
        if (n > 255) return { ok: false, error: `Decimal value ${n} is out of range (0-255).` };
        out.push(n);
      }
      return { ok: true, bytes: Uint8Array.from(out) };
    }
    case "binary": {
      const tokens = input.trim().split(/[\s,;]+/).filter(Boolean);
      const out: number[] = [];
      for (const t of tokens) {
        if (!/^[01]{1,8}$/.test(t)) return { ok: false, error: `"${t}" is not a binary byte (1-8 bits of 0/1).` };
        out.push(parseInt(t, 2));
      }
      return { ok: true, bytes: Uint8Array.from(out) };
    }
    case "ascii": {
      const bytes: number[] = [];
      const text = input.replace(/\\n/g, "\n").replace(/\\r/g, "\r").replace(/\\t/g, "\t");
      for (const ch of text) {
        const cp = ch.codePointAt(0) ?? 0;
        if (cp > 0x7f) return { ok: false, error: `Character "${ch}" is outside 7-bit ASCII. Use the UTF-8 decoder for multibyte text.` };
        bytes.push(cp);
      }
      return { ok: true, bytes: Uint8Array.from(bytes) };
    }
  }
}

function hexParse(input: string): ConvertResult {
  const r = parseHex(input);
  return r.ok ? { ok: true, bytes: r.bytes } : { ok: false, error: r.error };
}
