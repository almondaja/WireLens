"use client";

import { createContext, useContext } from "react";
import type { AppSettings } from "@/lib/storage/sessions";

export type TabId = "analyzer" | "inspector" | "patterns" | "visualizer" | "compare" | "decoder" | "samples";

export interface WorkspaceValue {
  hexInput: string;
  setHexInput: (value: string) => void;
  /** Parsed bytes of the current input, or null when input is empty/invalid. */
  bytes: Uint8Array | null;
  parseError: string | null;
  warnings: string[];
  /** Load HEX text into the analyzer input (also switches to Analyzer tab when `focus`). */
  loadHex: (hex: string, focus?: boolean) => void;
  /** Load raw bytes into the analyzer input. */
  loadBytes: (bytes: Uint8Array) => void;
  /** Capture A / B text for the comparison workspace (shared so the Sample Lab can prefill). */
  loadCompare: (a: string, b: string) => void;
  compareA: string;
  compareB: string;
  setCompareA: (value: string) => void;
  setCompareB: (value: string) => void;
  clearInput: () => void;
  tab: TabId;
  setTab: (tab: TabId) => void;
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  theme: "dark" | "light";
  toggleTheme: () => void;
}

export const WorkspaceContext = createContext<WorkspaceValue | null>(null);

export function useWorkspace(): WorkspaceValue {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("useWorkspace must be used inside <Workspace>.");
  return value;
}
