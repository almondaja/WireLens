"use client";

import { useMemo } from "react";
import { CopyButton, EmptyState, Panel } from "@/components/shared/ui";
import { useWorkspace } from "@/hooks/workspace-context";
import { computeChecksums } from "@/lib/checksum";

export function ChecksumPanel() {
  const { bytes } = useWorkspace();
  const results = useMemo(() => (bytes && bytes.length ? computeChecksums(bytes) : []), [bytes]);

  return (
    <Panel title="Checksum Calculator">
      {results.length === 0 ? (
        <EmptyState title="Load a capture to compute checksums" />
      ) : (
        <div className="overflow-x-auto -m-3">
          <table className="w-full min-w-[520px]">
            <thead>
              <tr className="border-b border-border">
                <th className="th">Algorithm</th>
                <th className="th">Value</th>
                <th className="th">Decimal</th>
                <th className="th">Byte order / note</th>
                <th className="th" />
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.id} className="border-b border-border/60 last:border-0 hover:bg-panel-2/50">
                  <td className="td text-zinc-200">{r.label}</td>
                  <td className="td mono text-accent">{r.hex}</td>
                  <td className="td mono text-zinc-400">{r.decimal}</td>
                  <td className="td text-[11px] text-zinc-500 whitespace-normal">{r.note}</td>
                  <td className="td">
                    <CopyButton text={r.hex} label="" className="!px-1.5" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {results.length > 0 ? (
        <p className="text-[11px] text-zinc-500 mt-3">
          Checksums are computed over all {bytes?.length} bytes. Parameters are listed in Docs.
        </p>
      ) : null}
    </Panel>
  );
}
