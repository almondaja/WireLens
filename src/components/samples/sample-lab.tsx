"use client";

import { ArrowRight, FlaskConical, GitCompare } from "lucide-react";
import { CopyButton, Panel } from "@/components/shared/ui";
import { SAMPLES, sampleById } from "@/data/samples";
import { useWorkspace } from "@/hooks/workspace-context";
import { formatCount } from "@/lib/utils";

export function SampleLab() {
  const { loadHex, loadCompare } = useWorkspace();
  const pairA = sampleById("capture-a");
  const pairB = sampleById("capture-b");

  return (
    <div className="space-y-4">
      <Panel title="Sample Laboratory">
        <p className="text-xs text-zinc-400">
          Simulated example datasets for exploring WireLens. These are synthetic test data — they do <strong>not</strong>{" "}
          represent real industrial protocols or real device captures. The random sample uses a fixed seed so it is
          reproducible.
        </p>
      </Panel>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {SAMPLES.map((s) => (
          <Panel key={s.id} title={s.name} actions={<span className="badge">{s.hex.split(" ").length} bytes</span>}>
            <p className="text-xs text-zinc-400">{s.description}</p>
            <pre className="mono text-[11px] leading-5 mt-2 bg-panel-2 border border-border rounded-md p-2 max-h-24 overflow-auto whitespace-pre-wrap break-all">
              {s.hex}
            </pre>
            <div className="flex flex-wrap gap-1.5 mt-2">
              <button type="button" className="btn-primary" onClick={() => loadHex(s.hex, true)}>
                <ArrowRight className="size-3.5" aria-hidden /> Load in Analyzer
              </button>
              <CopyButton text={s.hex} label="Copy HEX" />
            </div>
          </Panel>
        ))}
      </div>
      {pairA && pairB ? (
        <Panel title="Comparison pair">
          <p className="text-xs text-zinc-400">
            Capture A and Capture B differ in three places (2 changed bytes, 1 inserted byte). Load both into the comparison
            workspace to see the alignment.
          </p>
          <button
            type="button"
            className="btn-primary mt-2"
            onClick={() => loadCompare(pairA.hex, pairB.hex)}
          >
            <GitCompare className="size-3.5" aria-hidden /> Load pair into Capture Comparison
          </button>
        </Panel>
      ) : null}
      <Panel title="About the generator">
        <p className="text-xs text-zinc-500 flex items-start gap-2">
          <FlaskConical className="size-4 text-accent shrink-0 mt-0.5" aria-hidden />
          Need different data? The Analyzer tab includes a Data Generator (random bytes with optional seed, repeating
          patterns, incrementing sequences, custom length). {formatCount(SAMPLES.length)} samples are built in.
        </p>
      </Panel>
    </div>
  );
}
