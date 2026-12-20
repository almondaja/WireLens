"use client";

import { Modal } from "@/components/shared/ui";
import { useWorkspace } from "@/hooks/workspace-context";

export function SettingsDialog({ onClose }: { onClose: () => void }) {
  const { settings, updateSettings } = useWorkspace();
  return (
    <Modal title="Settings" onClose={onClose}>
      <div className="space-y-3">
        <label className="flex items-center justify-between gap-4">
          <span>
            <span className="text-zinc-200 block text-sm">Uppercase HEX</span>
            <span className="text-xs text-zinc-500">Display bytes as 7B instead of 7b.</span>
          </span>
          <input
            type="checkbox"
            className="size-4 accent-[var(--color-accent)]"
            checked={settings.upperHex}
            onChange={(e) => updateSettings({ upperHex: e.target.checked })}
          />
        </label>
        <label className="flex items-center justify-between gap-4">
          <span>
            <span className="text-zinc-200 block text-sm">Compact HEX output</span>
            <span className="text-xs text-zinc-500">Print 7B0102 without spaces in analyzer output.</span>
          </span>
          <input
            type="checkbox"
            className="size-4 accent-[var(--color-accent)]"
            checked={settings.hexSeparator === ""}
            onChange={(e) => updateSettings({ hexSeparator: e.target.checked ? "" : " " })}
          />
        </label>
        <label className="flex items-center justify-between gap-4">
          <span>
            <span className="text-zinc-200 block text-sm">Default bytes per row</span>
            <span className="text-xs text-zinc-500">Used by the stream visualizer (1–64).</span>
          </span>
          <input
            type="number"
            min={1}
            max={64}
            className="field !w-20 mono"
            value={settings.bytesPerRow}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (Number.isFinite(v)) updateSettings({ bytesPerRow: Math.min(64, Math.max(1, Math.floor(v))) });
            }}
          />
        </label>
        <label className="flex items-center justify-between gap-4">
          <span>
            <span className="text-zinc-200 block text-sm">Autosave analysis session</span>
            <span className="text-xs text-zinc-500">
              Stores the current HEX input in localStorage as you type. Off by default — nothing is saved unless you save it.
            </span>
          </span>
          <input
            type="checkbox"
            className="size-4 accent-[var(--color-accent)]"
            checked={settings.autosave}
            onChange={(e) => updateSettings({ autosave: e.target.checked })}
          />
        </label>
      </div>
    </Modal>
  );
}
