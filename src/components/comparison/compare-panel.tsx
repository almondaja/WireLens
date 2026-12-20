"use client";

import { useMemo, useRef, useState } from "react";
import { Download, GitCompare } from "lucide-react";
import { EmptyState, ErrorNote, Panel, Stat } from "@/components/shared/ui";
import { useWorkspace } from "@/hooks/workspace-context";
import { compareCaptures, type DiffOp } from "@/lib/comparison/diff";
import { comparisonToCsv, downloadFile } from "@/lib/export";
import { hexByte } from "@/lib/format";
import { parseHex } from "@/lib/parser/hex";
import { sampleById } from "@/data/samples";
import { cn, formatCount, formatOffset } from "@/lib/utils";

const ROW_HEIGHT = 24;
const VIEWPORT_HEIGHT = 460;

const OP_STYLES: Record<DiffOp["type"], string> = {
  same: "text-zinc-500",
  add: "text-ok",
  del: "text-err",
  change: "text-warn",
};

const OP_LABELS: Record<DiffOp["type"], string> = {
  same: "same",
  add: "added in B",
  del: "removed",
  change: "changed",
};

export function ComparePanel() {
  const { settings, compareA: textA, compareB: textB, setCompareA: setTextA, setCompareB: setTextB } = useWorkspace();
  const [onlyDiff, setOnlyDiff] = useState(true);
  const [scrollTop, setScrollTop] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  const parsedA = useMemo(() => (textA.trim() ? parseHex(textA) : null), [textA]);
  const parsedB = useMemo(() => (textB.trim() ? parseHex(textB) : null), [textB]);

  const bytesA = parsedA && parsedA.ok ? parsedA.bytes : null;
  const bytesB = parsedB && parsedB.ok ? parsedB.bytes : null;

  const comparison = useMemo(
    () => (bytesA && bytesB ? compareCaptures(bytesA, bytesB) : null),
    [bytesA, bytesB],
  );

  const rows = useMemo(() => {
    if (!comparison) return [] as DiffOp[];
    return onlyDiff ? comparison.ops.filter((o) => o.type !== "same") : comparison.ops;
  }, [comparison, onlyDiff]);

  const loadSamples = () => {
    const a = sampleById("capture-a");
    const b = sampleById("capture-b");
    if (a) setTextA(a.hex);
    if (b) setTextB(b.hex);
  };

  const hexCell = (value: number | null) => (value === null ? "··" : hexByte(value, settings.upperHex));

  const exportCsv = () => {
    if (!comparison) return;
    const csv = comparisonToCsv(
      comparison.ops.map((o) => ({
        offset: o.aIndex ?? o.bIndex ?? "",
        type: o.type,
        a: o.a === null ? "" : hexCell(o.a),
        b: o.b === null ? "" : hexCell(o.b),
      })),
    );
    downloadFile("wirelens-comparison.csv", csv, "text/csv");
  };

  const exportJson = () => {
    if (!comparison) return;
    const payload = {
      tool: "WireLens",
      exportedAt: new Date().toISOString(),
      method: comparison.method,
      stats: comparison.stats,
      differences: comparison.ops
        .filter((o) => o.type !== "same")
        .map((o) => ({ type: o.type, aIndex: o.aIndex, bIndex: o.bIndex, a: hexCell(o.a), b: hexCell(o.b) })),
    };
    downloadFile("wirelens-comparison.json", JSON.stringify(payload, null, 2), "application/json");
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <CaptureInput
          label="Capture A"
          value={textA}
          onChange={setTextA}
          error={parsedA && !parsedA.ok ? parsedA.error : null}
          byteCount={bytesA?.length ?? 0}
        />
        <CaptureInput
          label="Capture B"
          value={textB}
          onChange={setTextB}
          error={parsedB && !parsedB.ok ? parsedB.error : null}
          byteCount={bytesB?.length ?? 0}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-ghost" onClick={loadSamples}>
          <GitCompare className="size-3.5" aria-hidden /> Load sample pair (A/B)
        </button>
      </div>
      {!comparison ? (
        <Panel title="Comparison Result">
          <EmptyState title="Enter valid HEX for both captures">
            Both captures must parse cleanly. Captures may have different lengths.
          </EmptyState>
        </Panel>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-2">
            <Stat label="Similarity" value={`${comparison.stats.similarity.toFixed(2)}%`} />
            <Stat label="Total differences" value={formatCount(comparison.stats.totalDifferences)} />
            <Stat label="Changed" value={formatCount(comparison.stats.changed)} />
            <Stat label="Added in B" value={formatCount(comparison.stats.added)} />
            <Stat label="Removed" value={formatCount(comparison.stats.removed)} />
            <Stat label="Matched" value={formatCount(comparison.stats.matched)} />
            <Stat
              label="First differing offset"
              value={comparison.stats.firstDifferingOffset === null ? "—" : formatOffset(comparison.stats.firstDifferingOffset)}
              hint={
                comparison.stats.firstDifferingOffset === null ? "identical" : `dec ${comparison.stats.firstDifferingOffset}`
              }
            />
          </div>

          <Panel
            title={`Diff — ${formatCount(rows.length)} rows (${comparison.method === "lcs" ? "LCS alignment" : "positional fallback"})`}
            actions={
              <>
                <label className="flex items-center gap-1 text-[11px] text-zinc-500">
                  <input
                    type="checkbox"
                    className="accent-[var(--color-accent)]"
                    checked={onlyDiff}
                    onChange={(e) => setOnlyDiff(e.target.checked)}
                  />
                  Differences only
                </label>
                <button type="button" className="btn-ghost" onClick={exportCsv} disabled={!comparison}>
                  <Download className="size-3.5" aria-hidden /> CSV
                </button>
                <button type="button" className="btn-ghost" onClick={exportJson}>
                  <Download className="size-3.5" aria-hidden /> JSON
                </button>
              </>
            }
            bodyClassName="!p-0"
          >
            {comparison.method === "positional-fallback" ? (
              <p className="text-[11px] text-warn px-3 pt-2">
                Middle region too large for LCS; positional comparison was used for the differing region.
              </p>
            ) : null}
            {rows.length === 0 ? (
              <p className="text-xs text-ok px-3 py-4">No differences — the captures are identical.</p>
            ) : (
              <DiffTable
                rows={rows}
                scrollTop={scrollTop}
                setScrollTop={setScrollTop}
                scrollRef={scrollRef}
                hexCell={hexCell}
              />
            )}
            <p className="text-[10px] text-zinc-500 px-3 py-2 border-t border-border">
              Method: common prefix/suffix stripped, middle aligned with LCS (insertions and deletions keep following bytes
              aligned). Similarity = matched ÷ max(lenA, lenB) × 100.
            </p>
          </Panel>
        </>
      )}
    </div>
  );
}

function DiffTable({
  rows,
  scrollTop,
  setScrollTop,
  scrollRef,
  hexCell,
}: {
  rows: DiffOp[];
  scrollTop: number;
  setScrollTop: (v: number) => void;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  hexCell: (v: number | null) => string;
}) {
  const start = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - 8);
  const end = Math.min(rows.length, start + Math.ceil(VIEWPORT_HEIGHT / ROW_HEIGHT) + 16);
  const visible = rows.slice(start, end);
  return (
    <div>
      <div className="grid grid-cols-[88px_92px_1fr_1fr] border-b border-border bg-panel sticky top-0 z-10">
        <span className="th">Offset</span>
        <span className="th">Type</span>
        <span className="th">Capture A</span>
        <span className="th">Capture B</span>
      </div>
      <div
        ref={scrollRef}
        className="overflow-auto"
        style={{ height: VIEWPORT_HEIGHT }}
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
      >
        <div style={{ height: rows.length * ROW_HEIGHT, position: "relative" }}>
          <div style={{ transform: `translateY(${start * ROW_HEIGHT}px)` }}>
            {visible.map((op, i) => (
              <DiffRow key={`${start}-${i}`} op={op} hexCell={hexCell} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function DiffRow({ op, hexCell }: { op: DiffOp; hexCell: (v: number | null) => string }) {
  const offset = op.aIndex ?? op.bIndex ?? 0;
  return (
    <div
      style={{ height: ROW_HEIGHT }}
      className={cn(
        "grid grid-cols-[88px_92px_1fr_1fr] items-center text-xs mono border-b border-border/40",
        op.type === "add" && "bg-ok/5",
        op.type === "del" && "bg-err/5",
        op.type === "change" && "bg-warn/5",
      )}
    >
      <span className="px-2 text-zinc-500">{formatOffset(offset)}</span>
      <span className={cn("px-2", OP_STYLES[op.type])}>{OP_LABELS[op.type]}</span>
      <span className="px-2 text-zinc-200">
        {op.aIndex !== null ? <span className="text-zinc-600 mr-1.5">{formatOffset(op.aIndex)}</span> : null}
        {hexCell(op.a)}
      </span>
      <span className="px-2 text-zinc-200">
        {op.bIndex !== null ? <span className="text-zinc-600 mr-1.5">{formatOffset(op.bIndex)}</span> : null}
        {hexCell(op.b)}
      </span>
    </div>
  );
}

function CaptureInput({
  label,
  value,
  onChange,
  error,
  byteCount,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error: string | null;
  byteCount: number;
}) {
  return (
    <Panel title={label} actions={<span className="badge">{byteCount > 0 ? `${formatCount(byteCount)} bytes` : "empty"}</span>}>
      <textarea
        aria-label={`${label} HEX`}
        className="field mono text-xs leading-5 min-h-[96px] resize-y"
        spellCheck={false}
        placeholder="Paste HEX for this capture…"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {error ? (
        <div className="mt-2">
          <ErrorNote>{error}</ErrorNote>
        </div>
      ) : null}
    </Panel>
  );
}
