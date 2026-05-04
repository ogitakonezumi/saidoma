import type { SearchHistoryEntry } from "@/types";

const STORAGE_KEY = "saidoma_history";
const MAX_ENTRIES = 10;

export function getHistory(): SearchHistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SearchHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function addHistory(entry: SearchHistoryEntry): void {
  try {
    const current = getHistory().filter((h) => h.placeId !== entry.placeId);
    const updated = [entry, ...current].slice(0, MAX_ENTRIES);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // localStorage が使えない環境では何もしない
  }
}
