"use client";

import { useState } from "react";
import { Activity, BookOpen, Moon, Settings, Sun } from "lucide-react";
import { useWorkspace, type TabId } from "@/hooks/workspace-context";
import { DocsDialog } from "@/components/layout/docs-dialog";
import { SettingsDialog } from "@/components/layout/settings-dialog";

const TAB_TITLES: Record<TabId, string> = {
  analyzer: "HEX Analyzer",
  inspector: "Byte Inspector",
  patterns: "Pattern Detection",
  visualizer: "Stream Visualizer",
  compare: "Capture Comparison",
  decoder: "Data Decoder",
  samples: "Sample Laboratory",
};

export function Header() {
  const { tab, theme, toggleTheme } = useWorkspace();
  const [docsOpen, setDocsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <header className="border-b border-border bg-panel/80 backdrop-blur sticky top-0 z-30">
      <div className="mx-auto w-full max-w-[1600px] px-3 sm:px-4 lg:px-6 h-12 flex items-center gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-accent">
            <Activity className="size-5" aria-hidden />
          </span>
          <span className="font-semibold tracking-tight text-zinc-100 text-sm sm:text-base">WireLens</span>
          <span className="badge hidden sm:inline-flex">v1.0.0</span>
        </div>

        <div className="hidden md:flex items-center gap-2 ml-2 text-xs text-zinc-500 min-w-0">
          <span className="uppercase tracking-[0.12em] text-[10px]">Workspace</span>
          <span className="text-zinc-300 truncate">{TAB_TITLES[tab]}</span>
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <button type="button" className="btn-ghost" onClick={() => setDocsOpen(true)} title="Documentation">
            <BookOpen className="size-3.5" aria-hidden /> <span className="hidden sm:inline">Docs</span>
          </button>
          <button type="button" className="btn-ghost" onClick={() => setSettingsOpen(true)} title="Settings">
            <Settings className="size-3.5" aria-hidden /> <span className="hidden sm:inline">Settings</span>
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={toggleTheme}
            title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            aria-label="Toggle theme"
          >
            {theme === "dark" ? <Sun className="size-3.5" aria-hidden /> : <Moon className="size-3.5" aria-hidden />}
          </button>
        </div>
      </div>
      {docsOpen && <DocsDialog onClose={() => setDocsOpen(false)} />}
      {settingsOpen && <SettingsDialog onClose={() => setSettingsOpen(false)} />}
    </header>
  );
}
