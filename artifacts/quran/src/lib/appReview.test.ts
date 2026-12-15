import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  REVIEW_RULES,
  isReadingRoute,
  maybeRequestReview,
  openNativeReview,
  parseReviewState,
  recordReviewMoment,
  recordReviewVisit,
  reviewEligible,
  reviewStore,
  type ReviewState,
} from "./appReview";
import { connectDurableStorage, disconnectDurableStorageForTests, durableWritesSettled } from "./localStore";

const bridge = vi.hoisted(() => ({ requestReview: vi.fn(), openStoreReview: vi.fn() }));
const platform = vi.hoisted(() => ({ value: "ios" }));
vi.mock("@capacitor/core", () => ({ registerPlugin: () => bridge }));
vi.mock("./appConfig", () => ({ getCapacitorPlatform: () => platform.value }));
const DAY = 86_400_000;
const NOW = new Date("2026-12-03T12:00:00Z").getTime();
const used = (): ReviewState => ({
  firstSeen: NOW - 10 * DAY,
  activeDays: ["2026-11-25", "2026-11-28", "2026-12-03"],
  attempts: [],
  deferred: [],
  manualOpenedAt: null,
  pending: null,
});

beforeEach(() => {
  vi.resetAllMocks();
  disconnectDurableStorageForTests();
  reviewStore.reset();
  platform.value = "ios";
  bridge.requestReview.mockResolvedValue({ requested: true });
  bridge.openStoreReview.mockResolvedValue({ opened: true });
});

/** Simulates one achievement followed by the app reaching a calm screen. */
async function achieveAt(t: number, route = "/athkar") {
  recordReviewMoment("athkar", t);
  return maybeRequestReview(route, t + 2000);
}

describe("when a review may be requested", () => {
  it("needs real use first: three days since first use and three distinct days", () => {
    expect(reviewEligible(used(), NOW)).toBe(true);
    expect(reviewEligible({ ...used(), firstSeen: NOW - 2 * DAY }, NOW)).toBe(false);
    expect(reviewEligible({ ...used(), activeDays: ["2026-12-02", "2026-12-03"] }, NOW)).toBe(false);
    expect(reviewEligible({ ...used(), firstSeen: 0 }, NOW)).toBe(false);
  });

  it("keeps requests at least fourteen days apart (Apple: a week or two)", () => {
    expect(reviewEligible({ ...used(), attempts: [NOW - 14 * DAY + 1000] }, NOW)).toBe(false);
    expect(reviewEligible({ ...used(), attempts: [NOW - 14 * DAY] }, NOW)).toBe(true);
  });

  it("allows at most three requests in any 365 days, like StoreKit", () => {
    const three = [NOW - 300 * DAY, NOW - 150 * DAY, NOW - 20 * DAY];
    expect(reviewEligible({ ...used(), attempts: three }, NOW)).toBe(false);
    // The oldest one leaves the 365-day window.
    expect(reviewEligible({ ...used(), attempts: three }, NOW - 300 * DAY + 365 * DAY)).toBe(true);
    expect(REVIEW_RULES).toMatchObject({ maxPerWindow: 3, windowDays: 365, minDaysBetween: 14 });
  });

  it("pauses for 30 days after the person opened the store page themselves (not treated as rated)", () => {
    expect(reviewEligible({ ...used(), manualOpenedAt: NOW - 29 * DAY }, NOW)).toBe(false);
    expect(reviewEligible({ ...used(), manualOpenedAt: NOW - 30 * DAY }, NOW)).toBe(true);
  });

  it("over a simulated year and a half never exceeds three requests a year (so never three a month), spaced by 14 days or more", async () => {
    reviewStore.set(used());
    const asked: number[] = [];
    for (let h = 0; h < 540 * 24; h += 12) {
      const t = NOW + h * 3_600_000;
      if (await achieveAt(t)) asked.push(t);
    }
    for (let i = 0; i < asked.length; i++) {
      const inYear = asked.filter((x) => x <= asked[i] && asked[i] - x < 365 * DAY);
      expect(inYear.length).toBeLessThanOrEqual(3);
      const inMonth = asked.filter((x) => x <= asked[i] && asked[i] - x < 30 * DAY);
      expect(inMonth.length).toBeLessThanOrEqual(3);
      if (i) expect(asked[i] - asked[i - 1]).toBeGreaterThanOrEqual(14 * DAY);
    }
    expect(asked.length).toBeGreaterThan(0);
    expect(reviewStore.get().deferred.length).toBeGreaterThan(0);
  });
});

describe("requesting", () => {
  it("asks only after an achievement, never just because the app opened", async () => {
    reviewStore.set(used());
    recordReviewVisit(new Date(NOW));
    expect(await maybeRequestReview("/", NOW)).toBe(false);
    expect(bridge.requestReview).not.toHaveBeenCalled();
    expect(await achieveAt(NOW)).toBe(true);
    expect(bridge.requestReview).toHaveBeenCalledTimes(1);
  });

  it("uses each achievement once, so reopening the app does not ask again", async () => {
    reviewStore.set(used());
    expect(await achieveAt(NOW)).toBe(true);
    expect(await maybeRequestReview("/", NOW + 5000)).toBe(false);
    expect(bridge.requestReview).toHaveBeenCalledTimes(1);
    expect(reviewStore.get().pending).toBeNull();
    expect(reviewStore.get()).not.toHaveProperty("rated");
  });

  it("waits while the reader is open and drops a stale achievement", async () => {
    reviewStore.set(used());
    recordReviewMoment("wird", NOW);
    expect(isReadingRoute("/mushaf/2")).toBe(true);
    expect(await maybeRequestReview("/mushaf/2", NOW + 1000)).toBe(false);
    expect(reviewStore.get().pending).not.toBeNull();
    expect(await maybeRequestReview("/", NOW + REVIEW_RULES.pendingTtlMs + 1)).toBe(false);
    expect(reviewStore.get().pending).toBeNull();
    expect(bridge.requestReview).not.toHaveBeenCalled();
  });

  it("logs a skipped moment when limits do not allow a request", async () => {
    reviewStore.set({ ...used(), attempts: [NOW - DAY] });
    expect(await achieveAt(NOW)).toBe(false);
    expect(reviewStore.get().deferred).toHaveLength(1);
    expect(bridge.requestReview).not.toHaveBeenCalled();
  });

  it("does nothing on web or Android", async () => {
    reviewStore.set(used());
    for (const value of ["web", "android"]) {
      platform.value = value;
      expect(await achieveAt(NOW)).toBe(false);
    }
    expect(bridge.requestReview).not.toHaveBeenCalled();
  });

  it("handles a missing native plugin without repeating the attempt", async () => {
    reviewStore.set(used());
    bridge.requestReview.mockRejectedValue(new Error("unavailable"));
    expect(await achieveAt(NOW)).toBe(false);
    expect(await maybeRequestReview("/", NOW + 3000)).toBe(false);
    expect(bridge.requestReview).toHaveBeenCalledTimes(1);
    expect(reviewStore.get().attempts).toEqual([NOW + 2000]);
  });
});

describe("saved history", () => {
  it("keeps attempts, skipped moments and the manual opening across a restart", async () => {
    const values = new Map<string, string>();
    const backend = {
      get: async (key: string) => values.get(key) ?? null,
      set: async (key: string, value: string) => {
        values.set(key, value);
      },
    };
    await connectDurableStorage(backend, ["quran.review.v1"]);
    reviewStore.set(used());
    expect(await achieveAt(NOW)).toBe(true);
    expect(await achieveAt(NOW + DAY)).toBe(false);
    expect(await openNativeReview()).toBe(true);
    await durableWritesSettled();
    disconnectDurableStorageForTests();
    reviewStore.reset();
    await connectDurableStorage(backend, ["quran.review.v1"]);
    const s = reviewStore.get();
    expect(s.attempts).toEqual([NOW + 2000]);
    expect(s.deferred).toEqual([NOW + DAY + 2000]);
    expect(s.manualOpenedAt).not.toBeNull();
  });

  it("does not record a failed store opening", async () => {
    bridge.openStoreReview.mockResolvedValue({ opened: false });
    expect(await openNativeReview()).toBe(false);
    expect(reviewStore.get().manualOpenedAt).toBeNull();
  });

  it("reads the earlier saved format and repairs malformed entries", () => {
    expect(parseReviewState(null)).toBeNull();
    const old = { firstSeen: NOW, activeDays: ["2026-11-04"], attempts: [NOW], manualOpenedAt: null };
    expect(parseReviewState(old)).toEqual({ ...old, deferred: [], pending: null });
    expect(parseReviewState({ ...used(), attempts: [NaN, -1, NOW], activeDays: [null, "bad", "2026-11-04", "2026-11-04"], pending: { at: "x" } }))
      .toMatchObject({ attempts: [NOW], activeDays: ["2026-11-04"], pending: null });
  });
});
