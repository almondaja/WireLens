import { parseHex } from "./parser/hex";

export type ImportKind = "bin" | "hex" | "txt";

export type ImportResult =
  | { ok: true; kind: ImportKind; bytes: Uint8Array; note: string }
  | { ok: false; error: string };

/**
 * Turn a locally-read file into bytes. Pure (takes an ArrayBuffer), so it is unit-testable.
 * - .bin (or any binary MIME type): bytes are used verbatim.
 * - .hex / .txt: decoded as UTF-8 text and parsed as HEX.
 */
export function parseImportedFile(fileName: string, data: ArrayBufferLike, mimeType = ""): ImportResult {
  if (data.byteLength === 0) return { ok: false, error: `"${fileName}" is empty.` };
  const lower = fileName.toLowerCase();
  const ext = lower.includes(".") ? lower.slice(lower.lastIndexOf(".") + 1) : "";
  const looksBinary = ext === "bin" || ext === "dat" || ext === "raw" || /octet-stream|application\/binary/.test(mimeType);

  if (looksBinary) {
    return { ok: true, kind: "bin", bytes: new Uint8Array(data.slice(0)), note: `Read ${data.byteLength} raw bytes.` };
  }

  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(data);
  } catch {
    return { ok: false, error: `"${fileName}" is not valid UTF-8 text. Rename it with a .bin extension to import it as raw bytes.` };
  }

  const parsed = parseHex(text);
  if (!parsed.ok) return { ok: false, error: `"${fileName}": ${parsed.error}` };
  return { ok: true, kind: ext === "hex" ? "hex" : "txt", bytes: parsed.bytes, note: `Parsed ${parsed.bytes.length} bytes of HEX text.` };
}
