/// <reference lib="webworker" />
import { analyzeBytes, type AnalysisResult } from "@/lib/analyzer";

export interface AnalyzeRequest {
  id: number;
  bytes: Uint8Array;
  sequenceLengths: number[];
}

export interface AnalyzeResponse {
  id: number;
  result?: AnalysisResult;
  error?: string;
}

self.onmessage = (event: MessageEvent<AnalyzeRequest>) => {
  const { id, bytes, sequenceLengths } = event.data;
  try {
    const result = analyzeBytes(bytes, sequenceLengths);
    const response: AnalyzeResponse = { id, result };
    self.postMessage(response);
  } catch (err) {
    const response: AnalyzeResponse = { id, error: err instanceof Error ? err.message : "Analysis failed." };
    self.postMessage(response);
  }
};
