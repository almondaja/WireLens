import { toAscii, toBinary, toDecimal, toUtf8 } from "./format";

export type ExportFormat = "txt" | "hex" | "bin" | "csv" | "json";

export function buildExport(bytes: Uint8Array, format: ExportFormat, meta: Record<string, unknown> = {}): { content: string | Uint8Array; mime: string; extension: string } {
  switch (format) {
    case "txt":
      return { content: toAscii(bytes), mime: "text/plain", extension: "txt" };
    case "hex":
      return {
        content: Array.from(bytes, (b) => b.toString(16).toUpperCase().padStart(2, "0")).join(" "),
        mime: "text/plain",
        extension: "hex",
      };
    case "bin":
      return { content: bytes, mime: "application/octet-stream", extension: "bin" };
    case "csv": {
      const rows = ["offset,hex,decimal,binary,ascii"];
      for (let i = 0; i < bytes.length; i++) {
        const b = bytes[i];
        rows.push([i, b.toString(16).toUpperCase().padStart(2, "0"), b, b.toString(2).padStart(8, "0"), `"${toAscii(bytes.subarray(i, i + 1))}"`].join(","));
      }
      return { content: rows.join("\n"), mime: "text/csv", extension: "csv" };
    }
    case "json":
      return {
        content: JSON.stringify(
          {
            tool: "WireLens",
            exportedAt: new Date().toISOString(),
            byteCount: bytes.length,
            hex: Array.from(bytes, (b) => b.toString(16).toUpperCase().padStart(2, "0")).join(" "),
            decimal: toDecimal(bytes),
            binary: toBinary(bytes),
            ascii: toAscii(bytes),
            utf8: toUtf8(bytes),
            ...meta,
          },
          null,
          2,
        ),
        mime: "application/json",
        extension: "json",
      };
  }
}

/** Trigger a local download. Uses Blob + object URL and revokes it afterwards. */
export function downloadFile(filename: string, content: string | Uint8Array, mime: string): void {
  const blob =
    typeof content === "string"
      ? new Blob([content], { type: `${mime};charset=utf-8` })
      : new Blob([content.slice().buffer as ArrayBuffer], { type: mime });
  const url = URL.createObjectURL(blob);
  try {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    // Revoke after the browser has had a chance to start the download.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export function exportBytes(bytes: Uint8Array, format: ExportFormat, baseName = "wirelens-capture", meta: Record<string, unknown> = {}): void {
  const { content, mime, extension } = buildExport(bytes, format, meta);
  downloadFile(`${baseName}.${extension}`, content, mime);
}

/** Build a parseable HEX text for CSV/JSON comparison reports. */
export function comparisonToCsv(rows: Array<{ offset: number | string; type: string; a: string; b: string }>): string {
  const lines = ["offset,type,a_hex,b_hex"];
  for (const r of rows) lines.push([r.offset, r.type, r.a, r.b].join(","));
  return lines.join("\n");
}
