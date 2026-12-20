"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { analyzeBytes, type AnalysisResult } from "@/lib/analyzer";
import type { AnalyzeRequest, AnalyzeResponse } from "@/workers/analyze.worker";

interface AsyncState {
  bytes: Uint8Array | null;
  lengthsKey: string;
  result: AnalysisResult | null;
  error: string | null;
}

const EMPTY: AsyncState = { bytes: null, lengthsKey: "", result: null, error: null };

/**
 * Runs the full analysis off the main thread when a Worker is available.
 * Falls back to synchronous computation when Workers are unavailable
 * (e.g. restricted environments) or if the worker fails to load.
 */
export function useAnalysis(bytes: Uint8Array | null, sequenceLengths: number[]) {
  const [asyncState, setAsyncState] = useState<AsyncState>(EMPTY);
  const workerRef = useRef<Worker | null>(null);
  const requestId = useRef(0);
  const lengthsKey = sequenceLengths.join(",");
  const lengths = useMemo(
    () => lengthsKey.split(",").map(Number).filter((n) => n >= 2 && n <= 16),
    [lengthsKey],
  );
  const hasWorker = typeof Worker !== "undefined";

  const syncResult = useMemo(
    () => (hasWorker || !bytes || bytes.length === 0 ? null : analyzeBytes(bytes, lengths)),
    [hasWorker, bytes, lengths],
  );

  useEffect(() => {
    if (hasWorker === false || !bytes || bytes.length === 0) return;

    let cancelled = false;
    const id = ++requestId.current;

    const runSync = () => {
      if (cancelled) return;
      try {
        const result = analyzeBytes(bytes, lengths);
        setAsyncState({ bytes, lengthsKey, result, error: null });
      } catch (err) {
        setAsyncState({ bytes, lengthsKey, result: null, error: err instanceof Error ? err.message : "Analysis failed." });
      }
    };

    try {
      if (!workerRef.current) {
        workerRef.current = new Worker(new URL("../workers/analyze.worker.ts", import.meta.url), { type: "module" });
      }
      const worker = workerRef.current;
      worker.onmessage = (event: MessageEvent<AnalyzeResponse>) => {
        if (cancelled || event.data.id !== id) return;
        setAsyncState({
          bytes,
          lengthsKey,
          result: event.data.result ?? null,
          error: event.data.error ?? null,
        });
      };
      worker.onerror = () => runSync(); // worker failed to load — compute inline
      const request: AnalyzeRequest = { id, bytes, sequenceLengths: lengths };
      worker.postMessage(request);
    } catch {
      runSync();
    }

    return () => {
      cancelled = true;
    };
  }, [bytes, lengthsKey, lengths, hasWorker]);

  useEffect(() => {
    const worker = workerRef.current;
    return () => {
      worker?.terminate();
      workerRef.current = null;
    };
  }, []);

  if (!bytes || bytes.length === 0) return { result: null, pending: false, error: null };
  if (syncResult) return { result: syncResult, pending: false, error: null };
  if (asyncState.bytes === bytes && asyncState.lengthsKey === lengthsKey) {
    return { result: asyncState.result, pending: false, error: asyncState.error };
  }
  return { result: asyncState.bytes === bytes ? asyncState.result : null, pending: true, error: null };
}
