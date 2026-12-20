"use client";

import { useState } from "react";
import { Pencil, RotateCcw, Save, Trash2, X } from "lucide-react";
import { ErrorNote, Panel } from "@/components/shared/ui";
import { useWorkspace } from "@/hooks/workspace-context";
import {
  clearSessions,
  deleteSession,
  loadSessions,
  renameSession,
  saveSession,
  storageInfo,
  type SavedSession,
} from "@/lib/storage/sessions";
import { formatBytesLength } from "@/lib/utils";

export function SessionPanel() {
  const { bytes, loadHex } = useWorkspace();
  const [sessions, setSessions] = useState<SavedSession[]>(() => loadSessions());
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState(() => storageInfo());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  const run = (fn: () => SavedSession[]) => {
    try {
      setSessions(fn());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Storage operation failed.");
    }
    setInfo(storageInfo());
  };

  const onSave = () => {
    if (!bytes || bytes.length === 0) {
      setError("Nothing to save: load a valid capture first.");
      return;
    }
    run(() => saveSession(name, bytes));
    setName("");
  };

  const startRename = (s: SavedSession) => {
    setEditingId(s.id);
    setEditName(s.name);
  };

  const commitRename = () => {
    if (editingId) run(() => renameSession(editingId, editName));
    setEditingId(null);
  };

  return (
    <Panel title="Local Workspace — Saved Sessions" actions={<span className="badge">{info.available ? `localStorage · ${(info.usedBytes / 1024).toFixed(1)} KB used` : "storage unavailable"}</span>}>
      {!info.available ? (
        <ErrorNote>Browser storage is blocked in this context. Sessions cannot be saved.</ErrorNote>
      ) : null}
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          className="field flex-1"
          placeholder="Session name (e.g. sensor capture 12-20)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") onSave();
          }}
        />
        <button type="button" className="btn-primary justify-center" onClick={onSave} disabled={!bytes || bytes.length === 0}>
          <Save className="size-3.5" aria-hidden /> Save current capture
        </button>
      </div>
      {error ? (
        <div className="mt-2">
          <ErrorNote>{error}</ErrorNote>
        </div>
      ) : null}
      {sessions.length === 0 ? (
        <p className="text-[11px] text-zinc-500 mt-2">
          No saved sessions. Data is only stored on this device when you click Save.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-border/60">
          {sessions.map((s) => (
            <li key={s.id} className="py-2 flex flex-wrap items-center gap-2">
              {editingId === s.id ? (
                <>
                  <input
                    className="field !py-1 mono flex-1 min-w-[140px]"
                    value={editName}
                    autoFocus
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") commitRename();
                      if (e.key === "Escape") setEditingId(null);
                    }}
                  />
                  <button type="button" className="btn-ghost" onClick={commitRename}>
                    Save
                  </button>
                  <button type="button" className="btn-ghost" onClick={() => setEditingId(null)}>
                    <X className="size-3.5" aria-hidden />
                  </button>
                </>
              ) : (
                <>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs text-zinc-200 truncate">{s.name}</div>
                    <div className="text-[10px] text-zinc-500">
                      {s.byteCount} bytes ({formatBytesLength(s.byteCount)}) ·{" "}
                      {new Date(s.savedAt).toLocaleString()}
                    </div>
                  </div>
                  <button type="button" className="btn-ghost" onClick={() => loadHex(s.hex, true)} title="Load into analyzer">
                    <RotateCcw className="size-3.5" aria-hidden /> Restore
                  </button>
                  <button type="button" className="btn-ghost" onClick={() => startRename(s)} title="Rename">
                    <Pencil className="size-3.5" aria-hidden />
                  </button>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => run(() => deleteSession(s.id))}
                    title="Delete session"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {sessions.length > 0 ? (
        <button
          type="button"
          className="btn-ghost mt-2"
          onClick={() => run(() => clearSessions())}
        >
          <Trash2 className="size-3.5" aria-hidden /> Delete all sessions
        </button>
      ) : null}
    </Panel>
  );
}
