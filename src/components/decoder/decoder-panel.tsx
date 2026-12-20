"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Info } from "lucide-react";
import { CopyButton, EmptyState, ErrorNote, Panel, Stat } from "@/components/shared/ui";
import { useWorkspace } from "@/hooks/workspace-context";
import {
  DECODER_LABELS,
  DECODER_WIDTHS,
  decodeBytes,
  type DecoderConfig,
  type DecoderType,
  type Endianness,
} from "@/lib/decoder/decode";
import { formatOffset } from "@/lib/utils";

const TYPES = Object.keys(DECODER_LABELS) as DecoderType[];

export function DecoderPanel() {
  const { bytes } = useWorkspace();
  const [config, setConfig] = useState<DecoderConfig>({ type: "u16", endian: "little", offset: 0, length: 2 });

  const setType = (type: DecoderType) => {
    const w = DECODER_WIDTHS[type];
    setConfig((prev) => ({ ...prev, type, length: w > 0 ? w : Math.max(1, prev.length) }));
  };

  const result = bytes && bytes.length > 0 ? decodeBytes(bytes, config) : null;
  const width = DECODER_WIDTHS[config.type];
  const step = (delta: number) => {
    if (!bytes) return;
    const maxOffset = width > 0 ? Math.max(0, bytes.length - width) : Math.max(0, bytes.length - 1);
    setConfig((prev) => ({ ...prev, offset: Math.min(maxOffset, Math.max(0, prev.offset + delta)) }));
  };

  if (!bytes || bytes.length === 0) {
    return (
      <Panel title="Data Decoder">
        <EmptyState title="No capture loaded">Load HEX data in the Analyzer tab to decode values.</EmptyState>
      </Panel>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-4">
      <Panel title="Data Decoder — configuration">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <label className="text-[10px] uppercase tracking-[0.1em] text-zinc-500 col-span-2">
            Interpretation
            <select className="field mono mt-1" value={config.type} onChange={(e) => setType(e.target.value as DecoderType)}>
              {TYPES.map((t) => (
                <option key={t} value={t}>
                  {DECODER_LABELS[t]}
                </option>
              ))}
            </select>
          </label>
          <label className="text-[10px] uppercase tracking-[0.1em] text-zinc-500">
            Endianness
            <select
              className="field mono mt-1"
              value={config.endian}
              onChange={(e) => setConfig((prev) => ({ ...prev, endian: e.target.value as Endianness }))}
              disabled={width <= 1}
              title={width <= 1 ? "Byte order is irrelevant for single-byte and text formats" : undefined}
            >
              <option value="little">Little-endian</option>
              <option value="big">Big-endian</option>
            </select>
          </label>
          <label className="text-[10px] uppercase tracking-[0.1em] text-zinc-500">
            Start offset (bytes)
            <input
              type="number"
              min={0}
              max={Math.max(0, bytes.length - 1)}
              className="field mono mt-1"
              value={config.offset}
              onChange={(e) => {
                const v = Math.max(0, Math.floor(Number(e.target.value) || 0));
                setConfig((prev) => ({ ...prev, offset: v }));
              }}
            />
          </label>
          <label className="text-[10px] uppercase tracking-[0.1em] text-zinc-500">
            Length (bytes)
            <input
              type="number"
              min={1}
              max={bytes.length}
              className="field mono mt-1"
              value={config.length}
              disabled={width > 0}
              title={width > 0 ? `Fixed by the selected type: ${width} byte(s)` : undefined}
              onChange={(e) => {
                const v = Math.max(1, Math.floor(Number(e.target.value) || 1));
                setConfig((prev) => ({ ...prev, length: v }));
              }}
            />
          </label>
        </div>
        <div className="flex items-center gap-1.5 mt-3 flex-wrap">
          <button type="button" className="btn-ghost" onClick={() => step(-1)} title="Decode previous offset">
            <ChevronLeft className="size-3.5" aria-hidden /> Previous offset
          </button>
          <button type="button" className="btn-ghost" onClick={() => step(1)} title="Decode next offset">
            Next offset <ChevronRight className="size-3.5" aria-hidden />
          </button>
          <span className="text-[11px] text-zinc-500 ml-1">
            Capture: {bytes.length} bytes. Fixed-width types read exactly {width > 0 ? width : "N"} byte(s).
          </span>
        </div>
        {result && !result.ok ? (
          <div className="mt-3">
            <ErrorNote>{result.error}</ErrorNote>
          </div>
        ) : null}
        {result && result.ok ? (
          <div className="mt-3 space-y-2">
            <div className="bg-panel-2 border border-border rounded-md p-3">
              <div className="text-[10px] uppercase tracking-[0.1em] text-zinc-500">Decoded value</div>
              <div className="mono text-lg text-accent break-all mt-1">{result.value}</div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Raw bytes" value={result.rawHex} />
              <Stat
                label="Range"
                value={`${formatOffset(result.offset)} … ${formatOffset(result.offset + result.length - 1)}`}
              />
            </div>
            <div className="flex gap-1.5">
              <CopyButton text={result.value} label="Copy value" />
              <CopyButton text={result.rawHex} label="Copy raw HEX" />
            </div>
            <p className="text-[11px] text-zinc-500">{result.explanation}</p>
          </div>
        ) : null}
      </Panel>
      <div className="space-y-4">
        <Panel title="Important">
          <p className="text-xs text-zinc-400 flex gap-2">
            <Info className="size-4 text-accent shrink-0 mt-0.5" aria-hidden />
            Decoded values are possible interpretations of raw bytes, not guaranteed protocol meanings. The same bytes can
            be a counter, a sensor reading, two flags, or part of text depending on the protocol.
          </p>
        </Panel>
        <Panel title="How it works">
          <ul className="text-[11px] text-zinc-500 space-y-1 list-disc pl-4">
            <li>Numeric types use JavaScript DataView with the chosen endianness.</li>
            <li>Reads are refused if the range would exceed the capture — no partial or out-of-bounds reads.</li>
            <li>ASCII replaces non-printable bytes with &quot;.&quot;; UTF-8 flags invalid sequences.</li>
            <li>Float32/Float64 decode IEEE-754 binary values.</li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}
