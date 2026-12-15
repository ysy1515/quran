import { registerPlugin } from "@capacitor/core";
import { getCapacitorPlatform } from "./appConfig";
import { createLocalStore } from "./localStore";

// App Store rating requests (iOS). The app only *asks* StoreKit; Apple decides
// whether a prompt appears (at most three times in 365 days, never in TestFlight,
// and never if the person turned rating requests off). Apple does not tell the app
// whether a prompt was shown or a rating left, so nothing here records "rated".
//
// When: only right after a real achievement (finishing an athkar session or a
// wird portion), never on launch or while reading. Our limits match Apple's
// (at most 3 requests in any 365 days) and its advice to wait a week or two
// between requests, which also keeps within the owner's rule of at most 3 a month
// and 3 days apart: at least 14 days apart, only after 3 days and 3 distinct days
// of use, and not within 30 days of the person opening the store page themselves. Every request and every skipped moment is logged
// locally (native Preferences on iOS), so reopening the app never asks again.

export type ReviewMomentKind = "athkar" | "wird";

export interface ReviewState {
  firstSeen: number;
  activeDays: string[];
  /** Times a review request was handed to StoreKit (newest last). */
  attempts: number[];
  /** Achievements that came while the limits did not allow a request. */
  deferred: number[];
  manualOpenedAt: number | null;
  /** An achievement waiting for a calm moment (e.g. the reader was still open). */
  pending: { at: number; kind: ReviewMomentKind } | null;
}

const EMPTY: ReviewState = { firstSeen: 0, activeDays: [], attempts: [], deferred: [], manualOpenedAt: null, pending: null };
const DAY = 86_400_000;
export const REVIEW_RULES = {
  minDaysSinceFirstUse: 3,
  minActiveDays: 3,
  windowDays: 365,
  maxPerWindow: 3,
  minDaysBetween: 14,
  manualCooldownDays: 30,
  /** A pending achievement older than this is dropped instead of prompting later. */
  pendingTtlMs: 10 * 60_000,
} as const;

const validTime = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
const times = (v: unknown, keep: number) => (Array.isArray(v) ? v.filter(validTime).slice(-keep) : []);

export function parseReviewState(raw: unknown): ReviewState | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (!validTime(r.firstSeen) || !Array.isArray(r.activeDays) || !Array.isArray(r.attempts)) return null;
  const p = r.pending as Record<string, unknown> | null | undefined;
  return {
    firstSeen: r.firstSeen,
    activeDays: [...new Set(r.activeDays.filter((d): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)))].slice(-30),
    attempts: times(r.attempts, 12),
    deferred: times(r.deferred, 12),
    manualOpenedAt: validTime(r.manualOpenedAt) ? r.manualOpenedAt : null,
    pending: p && validTime(p.at) && (p.kind === "athkar" || p.kind === "wird") ? { at: p.at, kind: p.kind } : null,
  };
}

export const reviewStore = createLocalStore<ReviewState>("quran.review.v1", EMPTY, parseReviewState);
const AppReview = registerPlugin<{
  requestReview(): Promise<{ requested: boolean }>;
  openStoreReview(): Promise<{ opened: boolean }>;
}>("AppReview");

export function recordReviewVisit(now = new Date()) {
  const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  reviewStore.update((s) => ({
    ...s,
    firstSeen: s.firstSeen || now.getTime(),
    activeDays: [...new Set([...s.activeDays, day])].slice(-30),
  }));
}

export function reviewEligible(s: ReviewState, now = Date.now()): boolean {
  const R = REVIEW_RULES;
  const recent = s.attempts.filter((t) => now - t < R.windowDays * DAY);
  const last = s.attempts.length ? Math.max(...s.attempts) : null;
  return (
    s.firstSeen > 0 &&
    now - s.firstSeen >= R.minDaysSinceFirstUse * DAY &&
    s.activeDays.length >= R.minActiveDays &&
    recent.length < R.maxPerWindow &&
    (last === null || now - last >= R.minDaysBetween * DAY) &&
    (s.manualOpenedAt === null || now - s.manualOpenedAt >= R.manualCooldownDays * DAY)
  );
}

/** Call when the person finishes an athkar session or a wird portion. Never asks by itself. */
export function recordReviewMoment(kind: ReviewMomentKind, now = Date.now()) {
  if (getCapacitorPlatform() !== "ios") return;
  reviewStore.update((s) => ({ ...s, pending: { at: now, kind } }));
}

/** Screens where a prompt would interrupt reading. */
export function isReadingRoute(route: string): boolean {
  return /^\/mushaf(\/|$)/.test(route) || /^\/tafsir/.test(route);
}

let requesting = false;

/**
 * Uses a pending achievement, at most once. Returns true only when StoreKit was
 * asked (which still does not mean a prompt appeared).
 */
export async function maybeRequestReview(route: string, now = Date.now()): Promise<boolean> {
  if (getCapacitorPlatform() !== "ios" || requesting) return false;
  const s = reviewStore.get();
  if (!s.pending || isReadingRoute(route)) return false;
  if (now - s.pending.at > REVIEW_RULES.pendingTtlMs) {
    reviewStore.update((x) => ({ ...x, pending: null }));
    return false;
  }
  if (!reviewEligible(s, now)) {
    reviewStore.update((x) => ({ ...x, pending: null, deferred: [...x.deferred, now].slice(-12) }));
    return false;
  }
  requesting = true;
  // Record the attempt first, so a crash or reload can never repeat it.
  reviewStore.update((x) => ({ ...x, pending: null, attempts: [...x.attempts, now].slice(-12) }));
  try {
    return (await AppReview.requestReview()).requested;
  } catch {
    return false; // never interrupt the person with an automatic-review error
  } finally {
    requesting = false;
  }
}

export async function openNativeReview(): Promise<boolean> {
  const result = await AppReview.openStoreReview();
  // Opening the store is not a rating; it only pauses automatic requests for a while.
  if (result.opened) reviewStore.update((s) => ({ ...s, manualOpenedAt: Date.now() }));
  return result.opened;
}
