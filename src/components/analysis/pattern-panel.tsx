"use client";

import { useMemo, useState } from "react";
import { EmptyState, Panel, Stat } from "@/components/shared/ui";
import { FrequencyChart } from "@/components/analysis/frequency-chart";
import { useAnalysis } from "@/hooks/use-analysis";
import { useWorkspace } from "@/hooks/workspace-context";
import { ENTROPY_CAVEAT } from "@/lib/analyzer/entropy";
import { hexByte } from "@/lib/format";
import { formatCount, formatOffset } from "@/lib/utils";

export function PatternPanel() {
  const { bytes, settings } = useWorkspace();
  const [customLength, setCustomLength] = useState(5);
  const [showLength, setShowLength] = useState(2);
  const lengths = useMemo(() => [2, 3, 4, customLength], [customLength]);
  const { result, pending, error } = useAnalysis(bytes, lengths);

  if (!bytes) {
    return (
      <Panel title="Pattern Detection">
        <EmptyState title="No capture loaded">Enter HEX in the Analyzer tab to run pattern and entropy analysis.</EmptyState>
      </Panel>
    );
  }
  if (error) {
    return (
      <Panel title="Pattern Detection">
        <p className="text-xs text-err">Analysis failed: {error}</p>
      </Panel>
    );
  }
  if (!result) {
    return (
      <Panel title="Pattern Detection">
        <p className="text-xs text-zinc-500">Analyzing{pending ? "…" : ""}</p>
      </Panel>
    );
  }

  const seq = result.sequences.find((s) => s.length === showLength);
  const lengthsAvailable = [2, 3, 4, customLength].filter((v, i, a) => a.indexOf(v) === i);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        <Stat label="Bytes" value={formatCount(result.byteCount)} />
        <Stat label="Distinct values" value={formatCount(result.frequency.distinct)} />
        <Stat label="Consecutive runs" value={formatCount(result.runs.length)} hint="min length 2" />
        <Stat
          label="Entropy"
          value={`${result.entropy.bits.toFixed(3)} bits/byte`}
          hint={`${(result.entropy.normalized * 100).toFixed(1)}% of 8-bit max`}
        />
      </div>

      <Panel title="Entropy Analysis">
        <div className="flex items-center gap-3">
          <div className="flex-1 h-2 bg-panel-2 rounded overflow-hidden">
            <div className="h-full bg-accent" style={{ width: `${(result.entropy.normalized * 100).toFixed(1)}%` }} />
          </div>
          <span className="mono text-xs text-zinc-300">
            {result.entropy.bits.toFixed(3)} / 8.000 bits
          </span>
        </div>
        <p className="text-xs text-zinc-400 mt-2">{result.entropy.interpretation}</p>
        <p className="text-[11px] text-warn mt-1">{ENTROPY_CAVEAT}</p>
      </Panel>

      <Panel title="Byte Frequency">
        <FrequencyChart frequency={result.frequency} upperHex={settings.upperHex} />
        <p className="text-[11px] text-zinc-500 mt-2">
          Most frequent:{" "}
          {result.frequency.mostFrequent
            .slice(0, 5)
            .map((e) => `0x${hexByte(e.value, settings.upperHex)} ×${e.count}`)
            .join(", ")}
          . Least frequent:{" "}
          {result.frequency.leastFrequent
            .slice(0, 5)
            .map((e) => `0x${hexByte(e.value, settings.upperHex)} ×${e.count}`)
            .join(", ")}
          .
        </p>
      </Panel>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel title="Repeated Bytes (consecutive runs)">
          {result.runs.length === 0 ? (
            <EmptyState title="No consecutive repeats">No byte value repeats back-to-back in this capture.</EmptyState>
          ) : (
            <div className="overflow-y-auto max-h-72 border border-border rounded-md">
              <table className="w-full">
                <thead className="sticky top-0 bg-panel">
                  <tr className="border-b border-border">
                    <th className="th">Byte</th>
                    <th className="th">Offset</th>
                    <th className="th">Repeats</th>
                  </tr>
                </thead>
                <tbody>
                  {result.runs.slice(0, 200).map((r, i) => (
                    <tr key={`${r.offset}-${i}`} className="border-b border-border/50 last:border-0">
                      <td className="td mono text-zinc-100">0x{hexByte(r.value, settings.upperHex)}</td>
                      <td className="td mono text-zinc-400">{formatOffset(r.offset)} ({r.offset})</td>
                      <td className="td mono text-accent">×{r.length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {result.runs.length > 200 ? (
            <p className="text-[11px] text-zinc-500 mt-2">Showing first 200 of {formatCount(result.runs.length)} runs.</p>
          ) : null}
        </Panel>
        <Panel title="Repeated Sequences (overlapping windows)">
          <div className="flex items-center gap-1.5 flex-wrap mb-2">
            {lengthsAvailable.map((len) => (
              <button
                key={len}
                type="button"
                onClick={() => setShowLength(len)}
                className={`px-2 py-1 rounded border text-xs ${
                  showLength === len ? "border-accent text-accent bg-accent/10" : "border-border text-zinc-400 hover:text-zinc-100"
                }`}
              >
                {len}-byte
              </button>
            ))}
            <label className="ml-auto flex items-center gap-1 text-[11px] text-zinc-500">
              Custom
              <input
                type="number"
                min={2}
                max={16}
                value={customLength}
                onChange={(e) => {
                  const v = Math.min(16, Math.max(2, Math.floor(Number(e.target.value) || 2)));
                  setCustomLength(v);
                  setShowLength(v);
                }}
                className="field !w-16 !py-1 mono !text-xs"
              />
            </label>
          </div>
          {!seq || seq.matches.length === 0 ? (
            <EmptyState title={`No repeated ${showLength}-byte sequences`}>
              Every {showLength}-byte window occurs once.
            </EmptyState>
          ) : (
            <div className="overflow-y-auto max-h-72 border border-border rounded-md">
              <table className="w-full">
                <thead className="sticky top-0 bg-panel">
                  <tr className="border-b border-border">
                    <th className="th">Pattern</th>
                    <th className="th">Count</th>
                    <th className="th">Positions</th>
                    <th className="th">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {seq.matches.slice(0, 200).map((m) => (
                    <tr key={m.pattern} className="border-b border-border/50 last:border-0">
                      <td className="td mono text-zinc-100">{settings.upperHex ? m.pattern.toUpperCase() : m.pattern}</td>
                      <td className="td mono text-accent">×{m.count}</td>
                      <td className="td mono text-zinc-400 text-[11px] whitespace-normal">
                        {m.positions.map((p) => "0x" + p.toString(16).toUpperCase()).join(", ")}
                        {m.count > m.positions.length ? " …" : ""}
                      </td>
                      <td className="td mono text-zinc-400">{m.percentage.toFixed(2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="text-[11px] text-zinc-500 mt-2">
            Method: every {showLength}-byte window is indexed; windows occurring 2+ times are listed. Overlapping matches are
            counted separately.{" "}
            {seq ? `${formatCount(seq.matches.length)} distinct repeated pattern(s) across ${formatCount(seq.totalWindows)} windows.` : ""}
          </p>
        </Panel>
      </div>
    </div>
  );
}
