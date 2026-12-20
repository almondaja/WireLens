"use client";

import { HexInput } from "@/components/analyzer/hex-input";
import { AnalysisOutput } from "@/components/analyzer/analysis-output";
import { ChecksumPanel } from "@/components/analyzer/checksum-panel";
import { ConverterPanel } from "@/components/analyzer/converter-panel";
import { GeneratorPanel } from "@/components/analyzer/generator-panel";
import { SessionPanel } from "@/components/analyzer/session-panel";
import { useWorkspace } from "@/hooks/workspace-context";

export function AnalyzerPanel() {
  const { warnings } = useWorkspace();
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <HexInput />
        <AnalysisOutput />
      </div>
      {warnings.length > 0 ? (
        <p className="text-[11px] text-warn">
          {warnings.join(" ")} For captures above 100 KB the byte table and stream view stay virtualized; comparison may
          use the documented positional fallback.
        </p>
      ) : null}
      <ChecksumPanel />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ConverterPanel />
        <GeneratorPanel />
      </div>
      <SessionPanel />
    </div>
  );
}
