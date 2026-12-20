"use client";

import { Activity, Binary, FlaskConical, GitCompare, Search, Table2, Waves } from "lucide-react";
import { useWorkspace, type TabId } from "@/hooks/workspace-context";
import { cn } from "@/lib/utils";

const ITEMS: Array<{ id: TabId; label: string; icon: typeof Search }> = [
  { id: "analyzer", label: "Analyzer", icon: Search },
  { id: "inspector", label: "Byte Inspector", icon: Table2 },
  { id: "patterns", label: "Pattern Detection", icon: Activity },
  { id: "visualizer", label: "Stream Visualizer", icon: Waves },
  { id: "compare", label: "Comparison", icon: GitCompare },
  { id: "decoder", label: "Decoder", icon: Binary },
  { id: "samples", label: "Samples", icon: FlaskConical },
];

export function Nav() {
  const { tab, setTab } = useWorkspace();
  return (
    <nav aria-label="Workspace sections" className="border-b border-border bg-bg/60">
      <div className="mx-auto w-full max-w-[1600px] px-3 sm:px-4 lg:px-6 overflow-x-auto">
        <ul className="flex items-center gap-0.5 min-w-max" role="tablist">
          {ITEMS.map(({ id, label, icon: Icon }) => (
            <li key={id}>
              <button
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 border-transparent text-zinc-400 hover:text-zinc-100 transition-colors",
                  tab === id && "tab-active",
                )}
              >
                <Icon className="size-3.5" aria-hidden />
                {label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
