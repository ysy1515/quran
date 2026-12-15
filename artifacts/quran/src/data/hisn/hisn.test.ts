import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import raw from "./hisn-al-muslim.json";
import { HISN_CHAPTERS, countFollowsText, glueBrackets, hisnCount, hisnDhikr, normalizeArabic, searchHisn } from "./index";
import { DHIKR_INFO, NO_VIRTUE_TEXT, dhikrInfo, virtueReviewed } from "./virtues";
import { ATHKAR_CATEGORIES } from "../athkar";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

describe("Hisn al-Muslim content", () => {
  it("has every chapter (132) and every dhikr (267) in the book's order", () => {
    expect(HISN_CHAPTERS.map((c) => c.id)).toEqual(Array.from({ length: 132 }, (_, i) => i + 1));
    const ns = HISN_CHAPTERS.flatMap((c) => c.items.map((d) => d.n));
    expect(ns).toEqual(Array.from({ length: 267 }, (_, i) => i + 1));
    for (const c of HISN_CHAPTERS) {
      expect(c.title.trim()).not.toBe("");
      expect(c.items.length).toBeGreaterThan(0);
      for (const d of c.items) {
        expect(d.text.trim().length).toBeGreaterThan(1);
        expect(Number.isInteger(d.repeat) && d.repeat >= 1).toBe(true);
      }
    }
  });

  it("is byte-for-byte the text verified against hisnmuslim.com on 2026-12-03", () => {
    const data = raw as { chapters: { id: number; title: string; items: [number, string, number][] }[] };
    const rows = data.chapters.flatMap((c) => c.items.map(([n, text, rep]) => `${c.id}|${n}|${rep}|${sha(text)}`));
    expect(sha(rows.join("\n"))).toBe("cd980be0757d227e0bc4c07149adcb6129f1d4fc5d22ef5337710f434eb484ac");
    expect(sha(data.chapters.map((c) => `${c.id}|${c.title}`).join("\n"))).toBe(
      "df0ade4507b0f687f98d4f661bb180983bd3993fc284bed82210db520655b8b1",
    );
  });

  it("keeps the diacritics of the source (spot checks)", () => {
    expect(hisnDhikr(91).text).toContain("سُبْحَانَ");
    expect(hisnDhikr(91).text.match(/[\u064B-\u0652]/g)?.length).toBeGreaterThan(12);
    expect(hisnDhikr(197).text).toBe("((وَلَكَ)).");
    expect(hisnDhikr(1).text).toContain("أَحْيَانَا بَعْدَ مَا أَمَاتَنَا");
  });

  it("shows the count stated in the text only where the source's REPEAT disagrees", () => {
    expect(hisnCount(hisnDhikr(83))).toEqual({ kind: "times", times: 7 });
    expect(hisnDhikr(83).repeat).toBe(1);
    expect(countFollowsText(83)).toBe(true);
    expect(hisnCount(hisnDhikr(91))).toEqual({ kind: "times", times: 100 });
    expect(hisnCount(hisnDhikr(106))).toEqual({ kind: "inText" });
    expect(hisnCount(hisnDhikr(119))).toEqual({ kind: "times", times: 3 });
    for (const n of [31, 67, 195, 217, 236, 239, 243]) expect(hisnCount(hisnDhikr(n)), `dhikr ${n}`).toEqual({ kind: "inText" });
    // Reviewed and left as the source has them.
    expect(hisnCount(hisnDhikr(69))).toEqual({ kind: "times", times: 33 });
    for (const n of [248, 249, 253]) expect(hisnCount(hisnDhikr(n))).toEqual({ kind: "times", times: 1 });
  });
});

describe("search", () => {
  it("finds chapter titles, including ones with PDF ligature characters", () => {
    expect(normalizeArabic("اﻟﻤﺠلس")).toBe("المجلس");
    const ids = searchHisn("المجلس").map((r) => r.chapter.id);
    expect(ids).toEqual(expect.arrayContaining([84, 85]));
    expect(searchHisn("الكرب").some((r) => r.chapter.id === 35 && r.titleMatch)).toBe(true);
  });

  it("finds dhikr texts without needing diacritics, alef forms or every word adjacent", () => {
    const r = searchHisn("بسم الله الذي لا يضر");
    expect(r.find((x) => x.chapter.id === 27)?.matches.map((d) => d.n)).toContain(86);
    expect(searchHisn("اصبحنا واصبح الملك").flatMap((x) => x.matches.map((d) => d.n))).toEqual(expect.arrayContaining([77, 89]));
    expect(searchHisn("لا توجد هذه الكلمات معا ابدا xyz")).toEqual([]);
    expect(searchHisn("   ")).toEqual([]);
  });
});

describe("sections use the shared Hisn al-Muslim data", () => {
  it("keeps morning and evening first, without duplicates inside any section", () => {
    expect(ATHKAR_CATEGORIES.slice(0, 2).map((c) => c.id)).toEqual(["morning", "evening"]);
    for (const c of ATHKAR_CATEGORIES) {
      const ns = c.items.map((d) => d.n);
      expect(new Set(ns).size).toBe(ns.length);
      for (const d of c.items) expect(hisnDhikr(d.n)).toBe(d);
    }
  });

  it("splits chapter 27 by the book's own morning-only and evening-only marks", () => {
    const morning = ATHKAR_CATEGORIES.find((c) => c.id === "morning")!.items.map((d) => d.n);
    const evening = ATHKAR_CATEGORIES.find((c) => c.id === "evening")!.items.map((d) => d.n);
    expect(morning).not.toContain(97);
    expect(evening).not.toEqual(expect.arrayContaining([93]));
    for (const n of [93, 94, 95]) {
      expect(hisnDhikr(n).text).toContain("إذا أصبح");
      expect(evening).not.toContain(n);
    }
    expect(hisnDhikr(97).text).toContain("إذا أمسى");
    expect(morning.length + evening.length).toBe(24 * 2 - 4);
  });
});

describe("virtues and sources", () => {
  it("uses the exact sentence when no specific virtue was established", () => {
    expect(NO_VIRTUE_TEXT).toBe("لم نثبت فضلًا خاصًا لهذا الذكر من المصادر التي راجعناها");
    expect(dhikrInfo(77).virtues).toBeUndefined();
    expect(dhikrInfo(1).virtues).toBeUndefined();
    expect(dhikrInfo(9999)).toEqual({});
    expect(virtueReviewed(9999)).toBe(false);
    expect(virtueReviewed(77)).toBe(true);
  });

  it("attaches notes only to real dhikr numbers, and every claim names scholar, book, number and ruling", () => {
    for (const [key, info] of Object.entries(DHIKR_INFO)) {
      expect(() => hisnDhikr(Number(key))).not.toThrow();
      expect(info.virtues && info.unestablished).toBeFalsy();
      const all = [...(info.virtues ?? []).flatMap((v) => v.evidence), ...(info.sources ?? []), ...(info.unestablished?.evidence ?? [])];
      if (all.length === 0) expect(info.note?.trim(), `dhikr ${key}`).toBeTruthy();
      for (const e of all) for (const f of [e.by, e.book, e.ref, e.grade]) expect(f.trim()).not.toBe("");
      for (const v of info.virtues ?? []) expect(v.evidence.length).toBeGreaterThan(0);
    }
  });

  it("covers every morning, evening, sleep and post-prayer dhikr with a checked note", () => {
    for (const id of ["morning", "evening", "sleep", "post-prayer"]) {
      for (const d of ATHKAR_CATEGORIES.find((c) => c.id === id)!.items) expect(DHIKR_INFO[d.n], `dhikr ${d.n}`).toBeDefined();
    }
  });

  it("every established virtue says the virtue itself: its own hadith words or the dhikr's text", () => {
    for (const [key, info] of Object.entries(DHIKR_INFO)) {
      for (const v of info.virtues ?? []) expect(Boolean(v.text) || v.quoteDhikr === true, `dhikr ${key}`).toBe(true);
    }
  });

  it("reviews the evidence of every one of the 267 athkar", () => {
    for (let n = 1; n <= 267; n++) expect(virtueReviewed(n), `dhikr ${n}`).toBe(true);
    expect(Object.keys(DHIKR_INFO)).toHaveLength(267);
  });

  it("does not present weak or disputed virtues as established", () => {
    for (const n of [75, 80, 81, 83, 87, 98, 177, 209, 265]) {
      expect(dhikrInfo(n).virtues).toBeUndefined();
      expect(dhikrInfo(n).unestablished).toBeDefined();
    }
  });
});

describe("bracket display", () => {
  it("keeps brackets with their words without changing the stored text", () => {
    expect(glueBrackets("( الحمد لله )")).toBe("(\u00A0الحمد لله\u00A0)");
    expect(glueBrackets("((سبحان الله))")).toBe("((سبحان الله))");
    expect(glueBrackets("﴿ قل هو الله ﴾")).toBe("﴿\u00A0قل هو الله\u00A0﴾");
    expect(glueBrackets("a ( b ) c").replace(/\u00A0/g, " ")).toBe("a ( b ) c");
    expect(hisnDhikr(1).text.includes("\u00A0")).toBe(false);
  });
});
