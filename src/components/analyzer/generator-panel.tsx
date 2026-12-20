"use client";

import { useState } from "react";
import { ArrowRight, RefreshCw } from "lucide-react";
import { CopyButton, Panel } from "@/components/shared/ui";
import { useWorkspace } from "@/hooks/workspace-context";
import { generateBytes, type GeneratorMode } from "@/lib/generator";
import { toHex } from "@/lib/format";
import { parseHex } from "@/lib/parser/hex";

export function GeneratorPanel() {
  const { loadBytes } = useWorkspace();
  const [mode, setMode] = useState<GeneratorMode>("random");
  const [length, setLength] = useState(32);
  const [pattern, setPattern] = useState("AA 55");
  const [start, setStart] = useState(0);
  const [seed, setSeed] = useState("");
  const [result, setResult] = useState<{ hex: string; bytes: Uint8Array } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const generate = () => {
    setError(null);
    if (!Number.isInteger(length) || length < 1 || length > 1_048_576) {
      setError("Length must be a whole number between 1 and 1,048,576 bytes.");
      return;
    }
    let patternBytes: Uint8Array | undefined;
    if (mode === "repeating") {
      const parsed = parseHex(pattern);
      if (!parsed.ok) {
        setError(`Pattern: ${parsed.error}`);
        return;
      }
      patternBytes = parsed.bytes;
    }
    const seedNum = seed.trim() === "" ? undefined : Number(seed);
    if (seedNum !== undefined && (!Number.isFinite(seedNum) || !Number.isInteger(seedNum))) {
      setError("Seed must be an integer (leave empty for a time-based seed).");
      return;
    }
    try {
      const bytes = generateBytes({ mode, length, pattern: patternBytes, start, seed: seedNum });
      setResult({ hex: toHex(bytes), bytes });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed.");
    }
  };

  return (
    <Panel title="Data Generator">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-2">
        <label className="text-[10px] uppercase tracking-[0.1em] text-zinc-500 col-span-2 sm:col-span-1">
          Mode
          <select className="field mono mt-1" value={mode} onChange={(e) => setMode(e.target.value as GeneratorMode)}>
            <option value="random">Random bytes</option>
            <option value="repeating">Repeating pattern</option>
            <option value="incrementing">Incrementing</option>
          </select>
        </label>
        <label className="text-[10px] uppercase tracking-[0.1em] text-zinc-500">
          Length (bytes)
          <input
            type="number"
            min={1}
            max={1048576}
            className="field mono mt-1"
            value={length}
            onChange={(e) => setLength(Number(e.target.value))}
          />
        </label>
        {mode === "repeating" ? (
          <label className="text-[10px] uppercase tracking-[0.1em] text-zinc-500">
            Pattern (HEX)
            <input className="field mono mt-1" value={pattern} onChange={(e) => setPattern(e.target.value)} spellCheck={false} />
          </label>
        ) : null}
        {mode === "incrementing" ? (
          <label className="text-[10px] uppercase tracking-[0.1em] text-zinc-500">
            Start value (0-255)
            <input
              type="number"
              min={0}
              max={255}
              className="field mono mt-1"
              value={start}
              onChange={(e) => setStart(Number(e.target.value) & 0xff)}
            />
          </label>
        ) : null}
        {mode === "random" ? (
          <label className="text-[10px] uppercase tracking-[0.1em] text-zinc-500">
            Seed (optional)
            <input className="field mono mt-1" value={seed} onChange={(e) => setSeed(e.target.value)} placeholder="e.g. 42" />
          </label>
        ) : null}
        <div className="flex items-end">
          <button type="button" className="btn-primary w-full justify-center" onClick={generate}>
            <RefreshCw className="size-3.5" aria-hidden /> Generate
          </button>
        </div>
      </div>
      {error ? <p className="text-[11px] text-err mt-2">{error}</p> : null}
      {result ? (
        <div className="mt-3">
          <pre className="mono text-xs leading-5 bg-panel-2 border border-border rounded-md p-3 max-h-32 overflow-auto whitespace-pre-wrap break-all">
            {result.hex}
          </pre>
          <div className="flex gap-1.5 mt-2">
            <CopyButton text={result.hex} label="Copy HEX" />
            <button type="button" className="btn-ghost" onClick={() => loadBytes(result.bytes)}>
              <ArrowRight className="size-3.5" aria-hidden /> Load into Analyzer
            </button>
          </div>
        </div>
      ) : null}
    </Panel>
  );
}
