"use client";

import { useMemo, useRef, useState } from "react";
import { Minus, Plus, Search } from "lucide-react";
import { EmptyState, Panel } from "@/components/shared/ui";
import { ByteDetail } from "@/components/inspector/byte-detail";
import { useWorkspace } from "@/hooks/workspace-context";
import { findRepeatedSequences, findRuns } from "@/lib/analyzer/patterns";
import { parseByteQuery } from "@/lib/byte-query";
import { asciiChar, hexByte } from "@/lib/format";
import { cn, formatCount, formatOffset } from "@/lib/utils";

const VIEWPORT_HEIGHT = 520;
const ROW_GAP = 6;

export function StreamVisualizer() {
  const { bytes, settings } = useWorkspace();
  const [bprInput, setBprInput] = useState(settings.bytesPerRow);
  const [zoom, setZoom] = useState(1);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [highlightRepeats, setHighlightRepeats] = useState(true);
  const [scrollTop, setScrollTop] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  const bpr = Math.min(64, Math.max(4, bprInput));
  const cellW = 26 + zoom * 10;
  const cellH = 20 + zoom * 8;
  const rowH = cellH + ROW_GAP;

  const target = useMemo(() => parseByteQuery(query), [query]);

  // Repeat flags: 1 = part of a consecutive run (>=2), 2 = part of a repeated 3-byte sequence.
  const flags = useMemo(() => {
    const f = new Uint8Array(bytes?.length ?? 0);
    if (!bytes) return f;
    for (const r of findRuns(bytes)) f.fill(1, r.offset, r.offset + r.length);
    const seq = findRepeatedSequences(bytes, 3);
    let marked = 0;
    for (const m of seq.matches) {
      if (marked >= 50) break;
      if (m.pattern.slice(0, 2) === m.pattern.slice(2, 4) && m.pattern.slice(2, 4) === m.pattern.slice(4, 6)) continue;
      for (const p of m.positions) f.fill(2, p, p + 3);
      marked++;
    }
    return f;
  }, [bytes]);

  if (!bytes || bytes.length === 0) {
    return (
      <Panel title="Stream Visualizer">
        <EmptyState title="No capture loaded">Load HEX data in the Analyzer tab to visualize the byte stream.</EmptyState>
      </Panel>
    );
  }

  const totalRows = Math.ceil(bytes.length / bpr);
  const startRow = Math.max(0, Math.floor(scrollTop / rowH) - 4);
  const endRow = Math.min(totalRows, startRow + Math.ceil(VIEWPORT_HEIGHT / rowH) + 8);
  const visibleRows: number[] = [];
  for (let r = startRow; r < endRow; r++) visibleRows.push(r);
  const hoverByte = hover !== null ? bytes[hover] : null;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-4">
      <Panel
        title={`Stream Visualizer — ${formatCount(bytes.length)} bytes`}
        actions={
          <>
            <div className="flex items-center gap-1">
              <Search className="size-3.5 text-zinc-500" aria-hidden />
              <input
                aria-label="Search and highlight byte value"
                className="field !py-1 !w-36 mono !text-xs"
                placeholder="Highlight: 7B / 123"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <label className="flex items-center gap-1 text-[11px] text-zinc-500">
              Bytes/row
              <input
                type="number"
                min={4}
                max={64}
                value={bprInput}
                onChange={(e) => setBprInput(Number(e.target.value) || 16)}
                className="field !w-16 !py-1 mono !text-xs"
              />
            </label>
            <button type="button" className="btn-ghost !px-1.5" onClick={() => setZoom((z) => Math.max(0, z - 1))} aria-label="Zoom out">
              <Minus className="size-3.5" aria-hidden />
            </button>
            <button type="button" className="btn-ghost !px-1.5" onClick={() => setZoom((z) => Math.min(3, z + 1))} aria-label="Zoom in">
              <Plus className="size-3.5" aria-hidden />
            </button>
            <label className="flex items-center gap-1 text-[11px] text-zinc-500">
              <input
                type="checkbox"
                className="accent-[var(--color-accent)]"
                checked={highlightRepeats}
                onChange={(e) => setHighlightRepeats(e.target.checked)}
              />
              Repeats
            </label>
          </>
        }
        bodyClassName="!p-0"
      >
        <div className="overflow-x-auto overflow-y-hidden">
          <div
            ref={scrollRef}
            className="overflow-y-auto overflow-x-auto"
            style={{ height: VIEWPORT_HEIGHT }}
            onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
          >
            <div style={{ height: totalRows * rowH, position: "relative", minWidth: 120 + bpr * (cellW + 2) }}>
              <div style={{ transform: `translateY(${startRow * rowH}px)` }}>
                {visibleRows.map((row) => {
                  const rowStart = row * bpr;
                  const rowEnd = Math.min(bytes.length, rowStart + bpr);
                  const cells = [];
                  for (let i = rowStart; i < rowEnd; i++) {
                    const b = bytes[i];
                    const isControl = b < 0x20 || b === 0x7f;
                    const isPrintable = !isControl && b < 0x7f;
                    const repeated = highlightRepeats && flags[i] > 0;
                    cells.push(
                      <button
                        key={i}
                        type="button"
                        onClick={() => setSelected(i)}
                        onMouseEnter={() => setHover(i)}
                        onMouseLeave={() => setHover((h) => (h === i ? null : h))}
                        title={`${formatOffset(i)} · 0x${hexByte(b)} · ${b}`}
                        style={{ width: cellW, height: cellH }}
                        className={cn(
                          "mono text-[10px] rounded-sm border flex items-center justify-center transition-colors",
                          isControl ? "text-zinc-500 border-border/60 bg-panel-2/40" : isPrintable ? "text-teal-300 border-border bg-panel-2" : "text-sky-300 border-border bg-panel-2",
                          repeated && flags[i] === 1 && (highlightRepeats ? "!border-accent/70 !bg-accent/15" : ""),
                          repeated && flags[i] === 2 && "!border-warn/60 !bg-warn/10",
                          target !== null && b === target && "ring-1 ring-white/70",
                          selected === i && "outline outline-1 outline-white",
                        )}
                      >
                        {hexByte(b, settings.upperHex)}
                      </button>,
                    );
                  }
                  return (
                    <div key={row} style={{ height: cellH, marginBottom: ROW_GAP }} className="flex items-center gap-0.5 px-2">
                      <span className="mono text-[10px] text-zinc-500 w-[76px] shrink-0">{formatOffset(rowStart)}</span>
                      <div className="flex gap-0.5">{cells}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
        <div className="border-t border-border px-3 py-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-zinc-500">
          <span className="flex items-center gap-1">
            <span className="inline-block size-2.5 rounded-sm border border-accent/70 bg-accent/15" /> consecutive run
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block size-2.5 rounded-sm border border-warn/60 bg-warn/10" /> repeated 3-byte sequence
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block size-2.5 rounded-sm border border-border bg-panel-2" /> printable
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block size-2.5 rounded-sm border border-border/60 bg-panel-2/40" /> control byte
          </span>
          <span className="ml-auto mono text-zinc-400">
            {hover !== null && hoverByte !== null
              ? `hover ${formatOffset(hover)} · 0x${hexByte(hoverByte, settings.upperHex)} · ${hoverByte} · ${JSON.stringify(asciiChar(hoverByte))} · bin ${hoverByte.toString(2).padStart(8, "0")}`
              : `rows ${startRow}–${endRow - 1} of ${formatCount(totalRows)} rendered`}
          </span>
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel
          title={selected !== null ? `Inspecting ${formatOffset(selected)}` : "Click a byte to inspect"}
          actions={
            target !== null ? (
              <span className="badge">
                {formatCount(Array.from(bytes).filter((b) => b === target).length)} matches
              </span>
            ) : undefined
          }
        >
          {selected !== null ? (
            <ByteDetail index={selected} value={bytes[selected]} upper={settings.upperHex} />
          ) : (
            <EmptyState title="Nothing selected">Click any byte cell in the timeline to see all interpretations.</EmptyState>
          )}
        </Panel>
        <Panel title="Reading the stream">
          <ul className="text-[11px] text-zinc-500 space-y-1 list-disc pl-4">
            <li>Rows are virtualized: only the visible window is rendered, so 100 KB+ captures stay smooth.</li>
            <li>Offset markers on the left show the hex offset of each row&apos;s first byte.</li>
            <li>Zoom changes cell size; bytes per row changes the timeline width.</li>
            <li>Search highlights every matching byte value in white.</li>
            <li>Repeated sequences of length 3 (first 50 patterns) and consecutive runs are tinted.</li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}

