/** Local persistence (localStorage). Everything stays on the device. */

export interface SavedSession {
  id: string;
  name: string;
  /** HEX string of the capture. */
  hex: string;
  byteCount: number;
  savedAt: number;
}

const KEY = "wirelens.sessions.v1";
const SETTINGS_KEY = "wirelens.settings.v1";

function storage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null; // storage disabled by browser policy
  }
}

export function loadSessions(): SavedSession[] {
  const store = storage();
  if (!store) return [];
  try {
    const raw = store.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Drop corrupted entries instead of crashing.
    return parsed.filter(
      (s): s is SavedSession =>
        !!s &&
        typeof s === "object" &&
        typeof (s as SavedSession).id === "string" &&
        typeof (s as SavedSession).name === "string" &&
        typeof (s as SavedSession).hex === "string" &&
        typeof (s as SavedSession).savedAt === "number",
    );
  } catch {
    return [];
  }
}

function persist(sessions: SavedSession[]): void {
  const store = storage();
  if (!store) throw new Error("Local storage is not available in this browser context.");
  try {
    store.setItem(KEY, JSON.stringify(sessions));
  } catch {
    throw new Error("Could not save: browser storage is full or blocked.");
  }
}

export function saveSession(name: string, bytes: Uint8Array): SavedSession[] {
  const sessions = loadSessions();
  const session: SavedSession = {
    id: crypto.randomUUID(),
    name: name.trim() || "Untitled capture",
    hex: Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(" "),
    byteCount: bytes.length,
    savedAt: Date.now(),
  };
  const next = [session, ...sessions];
  persist(next);
  return next;
}

export function renameSession(id: string, name: string): SavedSession[] {
  const next = loadSessions().map((s) => (s.id === id ? { ...s, name: name.trim() || s.name } : s));
  persist(next);
  return next;
}

export function deleteSession(id: string): SavedSession[] {
  const next = loadSessions().filter((s) => s.id !== id);
  persist(next);
  return next;
}

export function clearSessions(): SavedSession[] {
  persist([]);
  return [];
}

/** Rough storage usage estimate in bytes (for the storage info panel). */
export function storageInfo(): { available: boolean; usedBytes: number } {
  const store = storage();
  if (!store) return { available: false, usedBytes: 0 };
  try {
    return { available: true, usedBytes: (store.getItem(KEY)?.length ?? 0) * 2 };
  } catch {
    return { available: false, usedBytes: 0 };
  }
}

export interface AppSettings {
  upperHex: boolean;
  hexSeparator: " " | "" ;
  bytesPerRow: number;
  autosave: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  upperHex: true,
  hexSeparator: " ",
  bytesPerRow: 16,
  autosave: false,
};

export function loadSettings(): AppSettings {
  const store = storage();
  if (!store) return DEFAULT_SETTINGS;
  try {
    const raw = store.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      upperHex: typeof parsed.upperHex === "boolean" ? parsed.upperHex : DEFAULT_SETTINGS.upperHex,
      hexSeparator: parsed.hexSeparator === "" ? "" : " ",
      bytesPerRow:
        typeof parsed.bytesPerRow === "number" && parsed.bytesPerRow >= 1 && parsed.bytesPerRow <= 64
          ? Math.floor(parsed.bytesPerRow)
          : DEFAULT_SETTINGS.bytesPerRow,
      autosave: parsed.autosave === true,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Non-critical: settings just won't persist.
  }
}
