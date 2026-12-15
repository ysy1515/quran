import raw from "./hisn-al-muslim.json";

// Hisn al-Muslim (حصن المسلم) by Sa'id ibn Ali ibn Wahf al-Qahtani, as published
// by the book's website (https://www.hisnmuslim.com/api/ar/husn_ar.json), bundled
// with the app so it works offline. Texts, diacritics and repeat counts are kept
// exactly as published; see docs/HISN-AL-MUSLIM.md for the source and checks.
// `n` is the dhikr number used by hisnmuslim.com (1–267, in book order).

export interface HisnDhikr {
  /** Dhikr number in the source (1–267). */
  n: number;
  /** Chapter (باب) number in the source (1–132). */
  chapter: number;
  text: string;
  /** REPEAT as published by the source. */
  repeat: number;
}

export interface HisnChapter {
  id: number;
  title: string;
  items: HisnDhikr[];
}

interface RawData {
  source: string;
  retrieved: string;
  chapters: { id: number; title: string; items: [number, string, number][] }[];
}

const data = raw as RawData;

export const HISN_SOURCE_URL = data.source;
export const HISN_RETRIEVED = data.retrieved;

/** All chapters in the book's order (chapter number 1 → 132). */
export const HISN_CHAPTERS: HisnChapter[] = data.chapters.map((c) => ({
  id: c.id,
  title: c.title,
  items: c.items.map(([n, text, repeat]) => ({ n, chapter: c.id, text, repeat })),
}));

const byNumber = new Map<number, HisnDhikr>();
const byChapter = new Map<number, HisnChapter>();
for (const c of HISN_CHAPTERS) {
  byChapter.set(c.id, c);
  for (const d of c.items) byNumber.set(d.n, d);
}

export function hisnDhikr(n: number): HisnDhikr {
  const d = byNumber.get(n);
  if (!d) throw new Error(`Unknown Hisn al-Muslim dhikr ${n}`);
  return d;
}

export function hisnChapter(id: number): HisnChapter | undefined {
  return byChapter.get(id);
}

/**
 * Where the published REPEAT (1) disagrees with the count the text itself states,
 * the badge follows the text. The text is never changed. Listed in the docs.
 */
const COUNT_FROM_TEXT: Record<number, number> = { 83: 7, 119: 3, 130: 3, 148: 7 };
/** Items that combine several counts inside their text; the badge points to the text. */
const COUNT_IN_TEXT = new Set([31, 66, 67, 106, 114, 138, 195, 217, 236, 239, 243]);

export type CountLabel = { kind: "times"; times: number } | { kind: "inText" };

export function hisnCount(d: HisnDhikr): CountLabel {
  if (COUNT_IN_TEXT.has(d.n)) return { kind: "inText" };
  return { kind: "times", times: COUNT_FROM_TEXT[d.n] ?? d.repeat };
}

/** True when the displayed count differs from the source's REPEAT field. */
export function countFollowsText(n: number): boolean {
  return n in COUNT_FROM_TEXT;
}

// ---------------------------------------------------------------- search

const DIACRITICS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;

/**
 * Search-only normalisation: compatibility forms (the source has some PDF
 * ligatures such as "اﻟﻤﺠلس"), no diacritics or tatweel, one form of alef,
 * ya and ta marbuta. Displayed text is never normalised.
 */
export function normalizeArabic(s: string): string {
  return s
    .normalize("NFKC")
    .replace(DIACRITICS, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const index = HISN_CHAPTERS.map((c) => ({
  chapter: c,
  title: normalizeArabic(c.title),
  texts: c.items.map((d) => ({ d, norm: normalizeArabic(d.text) })),
}));

export interface HisnSearchResult {
  chapter: HisnChapter;
  titleMatch: boolean;
  matches: HisnDhikr[];
}

/** Searches chapter titles and dhikr texts. Every word of the query must match. */
export function searchHisn(query: string): HisnSearchResult[] {
  const words = normalizeArabic(query).split(" ").filter(Boolean);
  if (!words.length) return [];
  const has = (s: string) => words.every((w) => s.includes(w));
  const out: HisnSearchResult[] = [];
  for (const e of index) {
    const titleMatch = has(e.title);
    const matches = e.texts.filter((t) => has(t.norm)).map((t) => t.d);
    if (titleMatch || matches.length) out.push({ chapter: e.chapter, titleMatch, matches });
  }
  return out;
}

/**
 * Display-only helper: keeps an opening bracket with the next word and a closing
 * bracket with the previous word, so a bracket never wraps onto a line of its own.
 * The space is replaced by a no-break space; the stored text is never changed.
 */
export function glueBrackets(text: string): string {
  return text.replace(/([(\uFD3F«[])[ \t]+/g, "$1\u00A0").replace(/[ \t]+([)\]\uFD3E»])/g, "\u00A0$1");
}
