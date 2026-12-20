"use client";

import { useRef, useState } from "react";
import { Trash2, Upload } from "lucide-react";
import { ErrorNote, Panel } from "@/components/shared/ui";
import { useWorkspace } from "@/hooks/workspace-context";
import { parseImportedFile } from "@/lib/import";
import { toHex } from "@/lib/format";
import { formatCount } from "@/lib/utils";

export function HexInput() {
  const { hexInput, setHexInput, parseError, warnings, clearInput, bytes, settings } = useWorkspace();
  const fileRef = useRef<HTMLInputElement>(null);
  const [importNote, setImportNote] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setImportError(null);
    setImportNote(null);
    try {
      const buffer = await file.arrayBuffer();
      const result = parseImportedFile(file.name, buffer, file.type);
      if (!result.ok) {
        setImportError(result.error);
        return;
      }
      setHexInput(toHex(result.bytes, " ", true));
      setImportNote(`${file.name}: ${result.note}`);
    } catch {
      setImportError(`Could not read "${file.name}".`);
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const byteCount = bytes?.length ?? 0;

  return (
    <Panel
      title="HEX Input"
      actions={
        <>
          <input
            ref={fileRef}
            type="file"
            accept=".txt,.hex,.bin,.dat,.raw,text/plain"
            className="hidden"
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
          <button type="button" className="btn-ghost" onClick={() => fileRef.current?.click()}>
            <Upload className="size-3.5" aria-hidden /> Import file
          </button>
          <button type="button" className="btn-ghost" onClick={clearInput} disabled={hexInput === ""}>
            <Trash2 className="size-3.5" aria-hidden /> Clear
          </button>
        </>
      }
    >
      <label htmlFor="hex-input" className="sr-only">
        Raw HEX data
      </label>
      <textarea
        id="hex-input"
        className="field mono text-[13px] leading-5 min-h-[120px] resize-y"
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        placeholder="7B 7B 7B 01 02 03 10 FF A0"
        value={hexInput}
        onChange={(e) => setHexInput(e.target.value)}
      />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-[11px] text-zinc-500">
        <span>
          Formats: <span className="mono text-zinc-400">7B 01</span>, <span className="mono text-zinc-400">7B:01</span>,{" "}
          <span className="mono text-zinc-400">7B-01</span>, <span className="mono text-zinc-400">7B,01</span>,{" "}
          <span className="mono text-zinc-400">7B01</span>, <span className="mono text-zinc-400">0x7B</span>, newlines
        </span>
        <span className="ml-auto">
          {byteCount > 0 ? `${formatCount(byteCount)} bytes parsed` : "No valid bytes yet"}
        </span>
      </div>
      {hexInput.trim() === "" ? (
        <p className="text-[11px] text-zinc-500 mt-1">
          Paste HEX above, import a .txt/.hex/.bin file, or load a sample from the Samples tab.
          {settings.autosave ? " Autosave is on: input is kept locally in this browser." : ""}
        </p>
      ) : null}
      {parseError ? (
        <div className="mt-2">
          <ErrorNote>{parseError}</ErrorNote>
        </div>
      ) : null}
      {importError ? (
        <div className="mt-2">
          <ErrorNote>{importError}</ErrorNote>
        </div>
      ) : null}
      {importNote ? <p className="text-[11px] text-ok mt-2">{importNote}</p> : null}
      {warnings.map((w) => (
        <p key={w} className="text-[11px] text-warn mt-2">
          {w}
        </p>
      ))}
    </Panel>
  );
}
