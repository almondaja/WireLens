"use client";

import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { CopyButton, Panel } from "@/components/shared/ui";
import { convertToBytes, type ConvertSource } from "@/lib/converter";
import { toAscii, toBinary, toDecimal, toHex, toUtf8 } from "@/lib/format";
import { useWorkspace } from "@/hooks/workspace-context";

const SOURCES: Array<{ id: ConvertSource; label: string; placeholder: string }> = [
  { id: "hex", label: "HEX", placeholder: "7B 01 02" },
  { id: "decimal", label: "Decimal", placeholder: "123 1 2" },
  { id: "binary", label: "Binary", placeholder: "01111011 00000001" },
  { id: "ascii", label: "ASCII", placeholder: "Hello" },
];

export function ConverterPanel() {
  const { loadBytes } = useWorkspace();
  const [source, setSource] = useState<ConvertSource>("hex");
  const [input, setInput] = useState("");
  const result = useMemo(() => (input.trim() ? convertToBytes(source, input) : null), [source, input]);
  const bytes = result && result.ok ? result.bytes : null;
  const utf8 = useMemo(() => (bytes ? toUtf8(bytes) : null), [bytes]);

  const rows: Array<{ label: string; value: string; note?: string }> = bytes
    ? [
        { label: "HEX", value: toHex(bytes) },
        { label: "Decimal", value: toDecimal(bytes) },
        { label: "Binary", value: toBinary(bytes) },
        { label: "ASCII", value: toAscii(bytes) },
        { label: "UTF-8", value: utf8?.text ?? "", note: utf8 && !utf8.valid ? "invalid UTF-8 (replacement chars shown)" : undefined },
      ]
    : [];

  return (
    <Panel title="HEX Converter">
      <div className="flex flex-col sm:flex-row gap-2">
        <label className="sr-only" htmlFor="conv-source">
          Source format
        </label>
        <select
          id="conv-source"
          className="field sm:w-36 mono"
          value={source}
          onChange={(e) => setSource(e.target.value as ConvertSource)}
        >
          {SOURCES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        <input
          className="field mono flex-1"
          placeholder={SOURCES.find((s) => s.id === source)?.placeholder}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          spellCheck={false}
        />
      </div>
      {result && !result.ok ? <p className="text-[11px] text-err mt-2">{result.error}</p> : null}
      {bytes ? (
        <div className="mt-3 space-y-1.5">
          {rows.map((r) => (
            <div key={r.label} className="flex items-start gap-2 bg-panel-2 border border-border rounded-md px-2.5 py-1.5">
              <span className="text-[10px] uppercase tracking-[0.1em] text-zinc-500 w-16 pt-1 shrink-0">{r.label}</span>
              <span className="mono text-xs text-zinc-200 break-all flex-1">{r.value || "(empty)"}</span>
              <CopyButton text={r.value} label="" className="!px-1.5 shrink-0" />
            </div>
          ))}
          <button type="button" className="btn-ghost mt-1" onClick={() => loadBytes(bytes)}>
            <ArrowRight className="size-3.5" aria-hidden /> Load into Analyzer
          </button>
        </div>
      ) : null}
    </Panel>
  );
}
