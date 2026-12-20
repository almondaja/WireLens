import { byteFrequency, type FrequencyResult } from "./frequency";
import { shannonEntropy, type EntropyResult } from "./entropy";
import { findRepeatedSequences, findRuns, type RunResult, type SequenceResult } from "./patterns";

export interface AnalysisResult {
  byteCount: number;
  frequency: FrequencyResult;
  entropy: EntropyResult;
  runs: RunResult[];
  sequences: SequenceResult[];
}

export const SEQUENCE_LENGTHS = [2, 3, 4] as const;

/** Full analysis for a capture. Pure function — safe to run in a Web Worker. */
export function analyzeBytes(bytes: Uint8Array, sequenceLengths: readonly number[] = SEQUENCE_LENGTHS): AnalysisResult {
  return {
    byteCount: bytes.length,
    frequency: byteFrequency(bytes),
    entropy: shannonEntropy(bytes),
    runs: findRuns(bytes),
    sequences: sequenceLengths.map((len) => findRepeatedSequences(bytes, len)),
  };
}
