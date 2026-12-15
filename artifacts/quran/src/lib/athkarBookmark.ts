import { createLocalStore, useLocalStore } from "./localStore";

// One "فاصل" (bookmark) for the athkar: the list, the dhikr and how far into it
// the reader had scrolled. It has its own key, so Quran bookmarks, favourites
// and other saved data are never touched. On iOS/Android it is kept in native
// Preferences (see persistence.ts), so it survives closing and updating the app.

export interface AthkarBookmark {
  /** "morning", "evening", … for a section, or "hisn-<chapter>" for a Hisn al-Muslim chapter. */
  list: string;
  /** Hisn al-Muslim dhikr number. */
  n: number;
  /** Position of the dhikr in the list (0-based), used if the list changes. */
  index: number;
  /** Pixels between the top of the dhikr card and the top of the visible area (≥ 0). */
  offset: number;
  savedAt: string;
}

export const ATHKAR_BOOKMARK_KEY = "quran.athkarBookmark.v1";

const LIST_RE = /^(?:[a-z][a-z-]{0,30}|hisn-\d{1,3})$/;

export function parseAthkarBookmark(raw: unknown): AthkarBookmark | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const int = (v: unknown, max: number) => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= max ? v : null);
  const n = int(r.n, 10_000);
  const index = int(r.index, 10_000);
  const offset = typeof r.offset === "number" && Number.isFinite(r.offset) ? Math.max(0, Math.min(Math.round(r.offset), 100_000)) : 0;
  if (typeof r.list !== "string" || !LIST_RE.test(r.list) || n === null || n < 1 || index === null) return null;
  const savedAt = typeof r.savedAt === "string" && !Number.isNaN(Date.parse(r.savedAt)) ? r.savedAt : new Date(0).toISOString();
  return { list: r.list, n, index, offset, savedAt };
}

export const athkarBookmarkStore = createLocalStore<AthkarBookmark | null>(ATHKAR_BOOKMARK_KEY, null, parseAthkarBookmark);

export function useAthkarBookmark(): AthkarBookmark | null {
  return useLocalStore(athkarBookmarkStore);
}

export function setAthkarBookmark(b: Omit<AthkarBookmark, "savedAt">, now = new Date()) {
  athkarBookmarkStore.set({ ...b, offset: Math.max(0, Math.round(b.offset)), savedAt: now.toISOString() });
}

export function clearAthkarBookmark() {
  athkarBookmarkStore.set(null);
}

/** The screen that shows a bookmarked list. */
export function athkarListHref(list: string): string {
  const m = /^hisn-(\d+)$/.exec(list);
  return m ? `/athkar/hisn/${m[1]}` : `/athkar/${list}`;
}
