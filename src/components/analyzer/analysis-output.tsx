"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { CopyButton, EmptyState, Panel, Stat } from "@/components/shared/ui";
import { useWorkspace } from "@/hooks/workspace-context";
import { toAscii, toBinary, toDecimal, toHex, toUtf8 } from "@/lib/format";
import { exportBytes, type ExportFormat } from "@/lib/export";
import { formatCount, formatBytesLength } from "@/lib/utils";

type View = "hex" | "dec" | "bin" | "ascii" | "utf8";
const VIEWS: Array<{ id: View; label: string }> = [
  { id: "hex", label: "HEX" },
  { id: "dec", label: "Decimal" },
  { id: "bin", label: "Binary" },
  { id: "ascii", label: "ASCII" },
  { id: "utf8", label: "UTF-8" },
];

const EXPORTS: ExportFormat[] = ["txt", "hex", "bin", "csv", "json"];

export function AnalysisOutput() {
  const { bytes, settings } = useWorkspace();
  const [view, setView] = useState<View>("hex");

  const utf8 = useMemo(() => (bytes ? toUtf8(bytes) : null), [bytes]);
  const text = useMemo(() => {
    if (!bytes) return "";
    switch (view) {
      case "hex":
        return toHex(bytes, settings.hexSeparator, settings.upperHex);
      case "dec":
        return toDecimal(bytes, " ");
      case "bin":
        return toBinary(bytes, " ");
      case "ascii":
        return toAscii(bytes);
      case "utf8":
        return utf8?.text ?? "";
    }
  }, [bytes, view, settings.hexSeparator, settings.upperHex, utf8]);

  if (!bytes) {
    return (
      <Panel title="Analysis Output">
        <EmptyState title="No valid capture yet">
          Enter HEX data in the input panel. Results, conversions and exports appear here.
        </EmptyState>
      </Panel>
    );
  }

  return (
    <Panel
      title="Analysis Output"
      actions={
        <>
          {EXPORTS.map((fmt) => (
            <button
              key={fmt}
              type="button"
              className="btn-ghost"
              onClick={() => exportBytes(bytes, fmt, "wirelens-capture")}
              title={`Export as .${fmt}`}
            >
              <Download className="size-3.5" aria-hidden /> {fmt.toUpperCase()}
            </button>
          ))}
        </>
      }
    >
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <Stat label="Total bytes" value={formatCount(bytes.length)} hint={formatBytesLength(bytes.length)} />
        <Stat label="First byte" value={toHex(bytes.subarray(0, 1), " ", settings.upperHex)} hint={bytes.length ? `dec ${bytes[0]} · bin ${bytes[0].toString(2).padStart(8, "0")}` : ""} />
        <Stat label="Distinct values" value={formatCount(new Set(bytes).size)} hint="distinct byte values" />
        <Stat label="UTF-8 valid" value={utf8?.valid ? "Yes" : "No"} hint={utf8?.valid ? "decodes cleanly" : "contains invalid sequences"} />
      </div>

      <div className="mt-3 flex items-center gap-2 flex-wrap">
        <div className="flex rounded-md border border-border overflow-hidden" role="tablist" aria-label="Representation">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={view === v.id}
              onClick={() => setView(v.id)}
              className={`px-2.5 py-1 text-xs transition-colors ${
                view === v.id ? "bg-accent/15 text-accent" : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
        <CopyButton text={text} label={`Copy ${view.toUpperCase()}`} className="ml-auto" />
      </div>

      <pre className="mono text-xs leading-5 mt-2 bg-panel-2 border border-border rounded-md p-3 max-h-56 overflow-auto whitespace-pre-wrap break-all">
        {text || "(empty)"}
      </pre>
      {view === "utf8" && utf8 && !utf8.valid ? (
        <p className="text-[11px] text-warn mt-1">
          The bytes are not valid UTF-8; invalid sequences are shown as replacement characters (U+FFFD).
        </p>
      ) : null}
      {view === "ascii" ? (
        <p className="text-[11px] text-zinc-500 mt-1">Printable range 0x20–0x7E; other bytes are shown as &quot;.&quot;.</p>
      ) : null}
    </Panel>
  );
}
