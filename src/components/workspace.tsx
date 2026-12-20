"use client";

import { motion, MotionConfig } from "framer-motion";
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { Header } from "@/components/layout/header";
import { Nav } from "@/components/layout/nav";
import { AnalyzerPanel } from "@/components/analyzer/analyzer-panel";
import { ByteInspector } from "@/components/inspector/byte-inspector";
import { PatternPanel } from "@/components/analysis/pattern-panel";
import { StreamVisualizer } from "@/components/visualizer/stream-visualizer";
import { ComparePanel } from "@/components/comparison/compare-panel";
import { DecoderPanel } from "@/components/decoder/decoder-panel";
import { SampleLab } from "@/components/samples/sample-lab";
import { WorkspaceContext, type TabId, type WorkspaceValue } from "@/hooks/workspace-context";
import { parseHex } from "@/lib/parser/hex";
import { toHex } from "@/lib/format";
import {
  loadSettings,
  saveSettings,
  type AppSettings,
} from "@/lib/storage/sessions";

const THEME_KEY = "wirelens.theme";
const AUTOSAVE_KEY = "wirelens.draft";

/** Workspace is loaded client-only (dynamic, ssr: false), so storage can be read in initializers. */
function initialTheme(): "dark" | "light" {
  try {
    return localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

function initialDraft(autosave: boolean): string {
  if (!autosave) return "";
  try {
    return localStorage.getItem(AUTOSAVE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function Workspace() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [theme, setTheme] = useState<"dark" | "light">(() => initialTheme());
  const [hexInput, setHexInput] = useState(() => initialDraft(loadSettings().autosave));
  const [tab, setTab] = useState<TabId>("analyzer");
  const [compareA, setCompareA] = useState("");
  const [compareB, setCompareB] = useState("");

  // Sync the DOM attribute with the theme (external system, no state update).
  useEffect(() => {
    document.body.dataset.theme = theme;
  }, [theme]);

  // Optional autosave: only when the user enables it in Settings.
  useEffect(() => {
    if (!settings.autosave) return;
    try {
      if (hexInput === "") localStorage.removeItem(AUTOSAVE_KEY);
      else localStorage.setItem(AUTOSAVE_KEY, hexInput);
    } catch {
      // storage full/blocked — autosave silently skipped, no crash
    }
  }, [hexInput, settings.autosave]);

  const deferredInput = useDeferredValue(hexInput);
  const parsed = useMemo(() => {
    if (deferredInput.trim() === "") return null;
    return parseHex(deferredInput);
  }, [deferredInput]);

  const bytes = parsed && parsed.ok ? parsed.bytes : null;
  const parseError = parsed && !parsed.ok ? parsed.error : null;
  const warnings = parsed && parsed.ok ? parsed.warnings : [];

  const loadHex = useCallback((hex: string, focus = false) => {
    setHexInput(hex);
    if (focus) setTab("analyzer");
  }, []);

  const loadBytes = useCallback((data: Uint8Array) => {
    setHexInput(toHex(data, " ", true));
    setTab("analyzer");
  }, []);

  const clearInput = useCallback(() => setHexInput(""), []);

  const loadCompare = useCallback((a: string, b: string) => {
    setCompareA(a);
    setCompareB(b);
    setTab("compare");
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const value: WorkspaceValue = {
    hexInput,
    setHexInput,
    bytes,
    parseError,
    warnings,
    loadHex,
    loadBytes,
    loadCompare,
    compareA,
    compareB,
    setCompareA,
    setCompareB,
    clearInput,
    tab,
    setTab,
    settings,
    updateSettings,
    theme,
    toggleTheme,
  };

  return (
    <WorkspaceContext.Provider value={value}>
      <div className="min-h-screen flex flex-col">
        <Header />
        <Nav />
        <main className="flex-1 min-w-0 mx-auto w-full max-w-[1600px] px-3 sm:px-4 lg:px-6 py-4">
          <MotionConfig reducedMotion="user">
            <motion.div key={tab} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }}>
              {tab === "analyzer" && <AnalyzerPanel />}
              {tab === "inspector" && <ByteInspector />}
              {tab === "patterns" && <PatternPanel />}
              {tab === "visualizer" && <StreamVisualizer />}
              {tab === "compare" && <ComparePanel />}
              {tab === "decoder" && <DecoderPanel />}
              {tab === "samples" && <SampleLab />}
            </motion.div>
          </MotionConfig>
        </main>
        <footer className="border-t border-border px-4 py-3 text-[11px] text-zinc-500 flex flex-wrap items-center justify-between gap-2">
          <span>
            WireLens v1.0.0 — all analysis runs locally in your browser. No data leaves this device.
          </span>
          <span className="mono">Understand the data behind every byte.</span>
        </footer>
      </div>
    </WorkspaceContext.Provider>
  );
}
