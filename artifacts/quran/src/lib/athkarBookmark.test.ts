import { afterEach, describe, expect, it, vi } from "vitest";
import { athkarListHref, parseAthkarBookmark } from "./athkarBookmark";

class MemoryBackend {
  data = new Map<string, string>();
  async get(k: string) {
    return this.data.get(k) ?? null;
  }
  async set(k: string, v: string) {
    this.data.set(k, v);
  }
}

describe("athkar bookmark", () => {
  afterEach(async () => {
    const ls = await import("./localStore");
    ls.disconnectDurableStorageForTests();
  });

  it("validates saved values", () => {
    const ok = { list: "morning", n: 86, index: 9, offset: 40, savedAt: "2026-12-03T10:00:00.000Z" };
    expect(parseAthkarBookmark(ok)).toEqual(ok);
    expect(parseAthkarBookmark({ ...ok, list: "hisn-27" })?.list).toBe("hisn-27");
    expect(parseAthkarBookmark({ ...ok, list: "/evil" })).toBeNull();
    expect(parseAthkarBookmark({ ...ok, n: 0 })).toBeNull();
    expect(parseAthkarBookmark({ ...ok, offset: -5 })?.offset).toBe(0);
    expect(parseAthkarBookmark(null)).toBeNull();
  });

  it("maps lists to their screens", () => {
    expect(athkarListHref("evening")).toBe("/athkar/evening");
    expect(athkarListHref("hisn-104")).toBe("/athkar/hisn/104");
  });

  it("survives a restart and an update, and leaves Quran bookmarks and other data alone", async () => {
    const native = new MemoryBackend();
    {
      vi.resetModules();
      const ls = await import("./localStore");
      const b = await import("./bookmarks");
      const a = await import("./athkarBookmark");
      const d = await import("./dhikr");
      const { DURABLE_KEYS } = await import("./persistence");
      await ls.connectDurableStorage(native, DURABLE_KEYS);
      b.toggleBookmark({ surahNumber: 2, verseNumber: 255, pageNumber: 42, surahName: "البقرة" });
      d.tapDhikr();
      a.setAthkarBookmark({ list: "hisn-27", n: 86, index: 11, offset: 120 }, new Date("2026-12-03T10:00:00Z"));
      a.clearAthkarBookmark();
      a.setAthkarBookmark({ list: "evening", n: 86, index: 10, offset: 64 }, new Date("2026-12-03T18:00:00Z"));
      await ls.durableWritesSettled();
    }
    {
      vi.resetModules();
      const ls = await import("./localStore");
      const b = await import("./bookmarks");
      const a = await import("./athkarBookmark");
      const d = await import("./dhikr");
      const { DURABLE_KEYS } = await import("./persistence");
      await ls.connectDurableStorage(native, DURABLE_KEYS);
      expect(a.athkarBookmarkStore.get()).toEqual({ list: "evening", n: 86, index: 10, offset: 64, savedAt: "2026-12-03T18:00:00.000Z" });
      expect(b.bookmarksStore.get().map((x) => x.verseNumber)).toEqual([255]);
      expect(d.dhikrStore.get().count).toBe(1);
      a.clearAthkarBookmark();
      expect(a.athkarBookmarkStore.get()).toBeNull();
      expect(b.bookmarksStore.get()).toHaveLength(1);
    }
  });
});
