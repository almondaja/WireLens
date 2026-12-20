"use client";

import { useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Filter } from "lucide-react";
import { CopyButton, EmptyState, Panel } from "@/components/shared/ui";
import { useWorkspace } from "@/hooks/workspace-context";
import { ByteDetail, ByteFields } from "@/components/inspector/byte-detail";
import { asciiChar, hexByte, toAscii, toHex } from "@/lib/format";
import { parseByteQuery } from "@/lib/byte-query";
import { cn, formatCount, formatOffset } from "@/lib/utils";

const ROW_HEIGHT = 26;
const VIEWPORT_HEIGHT = 420;
const OVERSCAN = 8;

export function ByteInspector() {
  const { bytes, settings } = useWorkspace();
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [anchor, setAnchor] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [filterOnly, setFilterOnly] = useState(false);
  const [scrollTop, setScrollTop] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  const target = useMemo(() => parseByteQuery(query), [query]);
  const queryInvalid = query.trim() !== "" && target === null;

  const indices = useMemo(() => {
    if (!bytes) return [] as number[];
    if (filterOnly && target !== null) {
      const out: number[] = [];
      for (let i = 0; i < bytes.length; i++) if (bytes[i] === target) out.push(i);
      return out;
    }
    return Array.from({ length: bytes.length }, (_, i) => i);
  }, [bytes, filterOnly, target]);

  if (!bytes || bytes.length === 0) {
    return (
      <Panel title="Byte Inspector">
        <EmptyState title="No capture loaded">Load HEX data in the Analyzer tab to inspect individual bytes.</EmptyState>
      </Panel>
    );
  }

  const start = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const end = Math.min(indices.length, start + Math.ceil(VIEWPORT_HEIGHT / ROW_HEIGHT) + OVERSCAN * 2);
  const visible = indices.slice(start, end);

  const select = (index: number, e: React.MouseEvent) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (e.shiftKey && anchor !== null) {
        const [lo, hi] = anchor <= index ? [anchor, index] : [index, anchor];
        for (let i = lo; i <= hi; i++) next.add(i);
      } else if (e.ctrlKey || e.metaKey) {
        if (next.has(index)) next.delete(index);
        else next.add(index);
      } else {
        next.clear();
        next.add(index);
      }
      return next;
    });
    if (!e.shiftKey) setAnchor(index);
  };

  const selectedSorted = [...selected].sort((a, b) => a - b);
  const selectedBytes = Uint8Array.from(selectedSorted, (i) => bytes[i]);
  const selectedHex = toHex(selectedBytes, settings.hexSeparator, settings.upperHex);
  const single = selectedSorted.length === 1 ? selectedSorted[0] : null;
  const first = selectedSorted[0];
  const last = selectedSorted[selectedSorted.length - 1];
  const contiguous =
    selectedSorted.length > 0 && last - first + 1 === selectedSorted.length;

  const scrollToIndex = (index: number) => {
    const container = scrollRef.current;
    if (!container) return;
    const pos = indices.indexOf(index);
    if (pos < 0) return;
    const top = pos * ROW_HEIGHT;
    if (top < container.scrollTop || top > container.scrollTop + VIEWPORT_HEIGHT - ROW_HEIGHT) {
      container.scrollTop = Math.max(0, top - VIEWPORT_HEIGHT / 2);
      setScrollTop(container.scrollTop);
    }
  };

  const move = (delta: number) => {
    if (indices.length === 0) return;
    const current = single !== null ? single : (first ?? indices[0]);
    const pos = Math.max(0, indices.indexOf(current));
    const nextPos = Math.min(indices.length - 1, Math.max(0, pos + delta));
    const nextIndex = indices[nextPos];
    setSelected(new Set([nextIndex]));
    setAnchor(nextIndex);
    scrollToIndex(nextIndex);
  };

  const jumpToMatch = () => {
    if (target === null) return;
    for (let i = 0; i < bytes.length; i++) {
      if (bytes[i] === target) {
        setSelected(new Set([i]));
        setAnchor(i);
        if (!filterOnly) scrollToIndex(i);
        return;
      }
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-4">
      <Panel
        title={`Byte Inspector — ${formatCount(bytes.length)} bytes`}
        actions={
          <>
            <input
              aria-label="Search byte value (hex or decimal, 0-255)"
              className="field !py-1 !w-36 mono !text-xs"
              placeholder="Find byte: 7B / 123"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") jumpToMatch();
              }}
            />
            <button
              type="button"
              className={cn("btn-ghost", filterOnly && "!border-accent/60 !text-accent")}
              onClick={() => setFilterOnly((v) => !v)}
              title="Show only matching rows"
              aria-pressed={filterOnly}
            >
              <Filter className="size-3.5" aria-hidden /> Filter
            </button>
            <button type="button" className="btn-ghost" onClick={() => move(-1)} title="Previous byte" aria-label="Previous byte">
              <ChevronLeft className="size-3.5" aria-hidden />
            </button>
            <button type="button" className="btn-ghost" onClick={() => move(1)} title="Next byte" aria-label="Next byte">
              <ChevronRight className="size-3.5" aria-hidden />
            </button>
          </>
        }
        bodyClassName="!p-0"
      >
        {queryInvalid ? (
          <p className="text-[11px] text-err px-3 pt-2">Search must be a byte value: hex like 7B or decimal 0-255.</p>
        ) : null}
        {filterOnly && target !== null ? (
          <p className="text-[11px] text-zinc-500 px-3 pt-2">
            Filtering: {formatCount(indices.length)} of {formatCount(bytes.length)} bytes equal 0x{hexByte(target)} ({target}).
          </p>
        ) : null}
        <div
          ref={scrollRef}
          className="overflow-auto"
          style={{ height: VIEWPORT_HEIGHT }}
          onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
        >
          <div className="sticky top-0 z-10 bg-panel grid grid-cols-[92px_64px_72px_110px_54px_1fr] border-b border-border">
            <span className="th">Offset</span>
            <span className="th">HEX</span>
            <span className="th">Decimal</span>
            <span className="th">Binary</span>
            <span className="th">ASCII</span>
            <span className="th">Signed</span>
          </div>
          {indices.length === 0 ? (
            <p className="text-xs text-zinc-500 p-4">No bytes match the filter.</p>
          ) : (
            <div style={{ height: indices.length * ROW_HEIGHT, position: "relative" }}>
              <div style={{ transform: `translateY(${start * ROW_HEIGHT}px)` }}>
                {visible.map((i) => {
                  const b = bytes[i];
                  const isSelected = selected.has(i);
                  const isMatch = target !== null && b === target;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={(e) => select(i, e)}
                      style={{ height: ROW_HEIGHT }}
                      aria-pressed={isSelected}
                      className={cn(
                        "w-full text-left grid grid-cols-[92px_64px_72px_110px_54px_1fr] items-center border-b border-border/40 text-xs mono cursor-pointer hover:bg-panel-2",
                        isSelected && "!bg-accent/20 text-white",
                        !isSelected && isMatch && "bg-accent/5",
                      )}
                    >
                      <span className="px-2 text-zinc-500">{formatOffset(i)}</span>
                      <span className="px-2 text-zinc-100">{hexByte(b, settings.upperHex)}</span>
                      <span className="px-2 text-zinc-300">{b}</span>
                      <span className="px-2 text-zinc-400">{b.toString(2).padStart(8, "0")}</span>
                      <span className="px-2 text-zinc-300">{asciiChar(b)}</span>
                      <span className="px-2 text-zinc-500">{b > 127 ? b - 256 : b}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        <p className="text-[10px] text-zinc-500 px-3 py-2 border-t border-border">
          Click selects · Shift+click selects a range · Ctrl/Cmd+click toggles. {formatCount(indices.length)} rows,
          rendered window {start}–{Math.max(start, end - 1)}.
        </p>
      </Panel>
      <div className="space-y-4">
        <Panel
          title={single !== null ? `Byte at ${formatOffset(single)}` : selectedSorted.length > 1 ? "Selected range" : "Byte detail"}
          actions={selectedSorted.length > 0 ? <CopyButton text={selectedHex} label={`Copy (${selectedSorted.length})`} /> : undefined}
        >
          {single !== null ? (
            <ByteDetail index={single} value={bytes[single]} upper={settings.upperHex} />
          ) : selectedSorted.length > 1 ? (
            <div className="space-y-2 text-xs">
              <ByteFields
                items={[
                  { label: "From", value: `${formatOffset(first)} (${first})` },
                  { label: "To", value: `${formatOffset(last)} (${last})` },
                  { label: "Selected bytes", value: formatCount(selectedSorted.length) },
                  { label: "Range", value: contiguous ? `${formatOffset(first)}–${formatOffset(last)}` : "non-contiguous" },
                ]}
              />
              <div>
                <div className="text-[10px] uppercase tracking-[0.1em] text-zinc-500 mb-1">HEX</div>
                <pre className="mono text-[11px] bg-panel-2 border border-border rounded p-2 max-h-28 overflow-auto whitespace-pre-wrap break-all">
                  {selectedHex}
                </pre>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.1em] text-zinc-500 mb-1">ASCII</div>
                <pre className="mono text-[11px] bg-panel-2 border border-border rounded p-2 break-all">{toAscii(selectedBytes)}</pre>
              </div>
            </div>
          ) : (
            <EmptyState title="No byte selected">Click a row in the table to inspect it.</EmptyState>
          )}
        </Panel>

        <Panel title="Selection tips">
          <ul className="text-[11px] text-zinc-500 space-y-1 list-disc pl-4">
            <li>Offsets are shown in hexadecimal; the detail panel lists decimal too.</li>
            <li>Arrow buttons move byte by byte and scroll the table.</li>
            <li>Search accepts hex (7B, 0x7b) or decimal (123); press Enter to jump.</li>
            <li>Filter shows only rows equal to the searched byte.</li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}


