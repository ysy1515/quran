import { expect, test, type Page } from "@playwright/test";
import { mockApi } from "./mockApi";

async function open(page: Page, path: string, storage: Record<string, unknown> = {}) {
  await page.addInitScript((seed) => {
    sessionStorage.setItem("splash-shown", "1");
    if (!sessionStorage.getItem("seeded")) {
      sessionStorage.setItem("seeded", "1");
      for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, JSON.stringify(v));
    }
  }, storage);
  await mockApi(page);
  await page.goto(path);
  await expect(page.getByTestId("tabbar")).toBeVisible();
}

test("morning and evening stay first, then the sections, Hisn al-Muslim and the tasbeeh", async ({ page }) => {
  await open(page, "/athkar");
  const ids = await page.getByTestId("athkar-grid").locator("[data-testid^=tile-]").evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")));
  expect(ids.slice(0, 2)).toEqual(["tile-morning", "tile-evening"]);
  expect(ids.slice(-2)).toEqual(["tile-hisn", "tile-tasbeeh"]);
  expect(ids).toEqual(expect.arrayContaining(["tile-post-prayer", "tile-sleep", "tile-istighfar", "tile-praise", "tile-salah-nabi", "tile-istiazah"]));
});

test("Hisn al-Muslim lists all 132 chapters in order and opens a chapter", async ({ page }) => {
  await open(page, "/athkar");
  await page.getByTestId("tile-hisn").click();
  await expect(page).toHaveURL(/\/athkar\/hisn$/);
  const rows = page.locator("[data-testid^=hisn-chapter-]");
  await expect(rows).toHaveCount(132);
  await expect(rows.first()).toContainText("أذكار الاستيقاظ من النوم");
  await expect(rows.last()).toContainText("من أنواع الخير والآداب الجامعة");
  await page.getByTestId("hisn-chapter-27").click();
  await expect(page.getByTestId("dhikr-card")).toHaveCount(24);
  await page.getByTestId("hisn-next").click();
  await expect(page).toHaveURL(/\/athkar\/hisn\/28$/);
  await expect(page.getByTestId("dhikr-card")).toHaveCount(13);
});

test("search covers chapter titles and dhikr texts, without diacritics", async ({ page }) => {
  await open(page, "/athkar/hisn");
  await page.getByTestId("hisn-search").fill("الكرب");
  await expect(page.getByTestId("hisn-results")).toContainText("دعاء الكرب");
  await page.getByTestId("hisn-search").fill("حسبي الله لا اله الا هو");
  const result = page.getByTestId("hisn-results").getByRole("link").first();
  await expect(result).toBeVisible();
  await result.click();
  await expect(page).toHaveURL(/\/athkar\/hisn\/27\?d=83$/);
  await expect(page.locator('[data-dhikr="83"]')).toBeInViewport();
  // The athkar tab search reaches the book as well.
  await page.goto("/athkar");
  await page.getByTestId("athkar-search-toggle").click();
  await page.getByRole("searchbox").fill("دخول المسجد");
  await expect(page.getByRole("link", { name: /دعاء دخول المسجد/ })).toBeVisible();
});

test("«فضل الذكر ومصدره» shows a verified virtue with its source, or says plainly that none was established", async ({ page }) => {
  await open(page, "/athkar/morning");
  await page.locator('[data-dhikr="91"]').getByTestId("dhikr-info-btn").click();
  const sheet = page.getByRole("dialog", { name: "فضل الذكر ومصدره" });
  await expect(sheet).toBeVisible();
  await expect(sheet).toHaveAttribute("dir", "rtl");
  await expect(sheet.getByTestId("dhikr-virtue")).toContainText("لم يَأتِ أحَدٌ يَومَ القيامةِ بأفضَلَ");
  await expect(sheet.getByTestId("dhikr-evidence").first()).toContainText("صحيح مسلم");
  await expect(sheet.getByTestId("dhikr-evidence").first()).toContainText("٢٦٩٢");
  await page.keyboard.press("Escape");
  await page.locator('[data-dhikr="77"]').getByTestId("dhikr-info-btn").click();
  await expect(sheet.getByTestId("dhikr-no-virtue")).toHaveText("لم نثبت فضلًا خاصًا لهذا الذكر من المصادر التي راجعناها.");
  await expect(sheet).toContainText("صحيح مسلم");
  await page.keyboard.press("Escape");
  // A weak virtue is never shown as established.
  await page.locator('[data-dhikr="98"]').getByTestId("dhikr-info-btn").click();
  await expect(sheet.getByTestId("dhikr-no-virtue")).toBeVisible();
  await expect(sheet.getByTestId("dhikr-unestablished")).toContainText("السلسلة الضعيفة");
  await page.keyboard.press("Escape");
  // Hisn chapters outside the daily sections are reviewed too.
  await page.goto("/athkar/hisn/1");
  await page.locator('[data-dhikr="2"]').getByTestId("dhikr-info-btn").click();
  await expect(sheet.getByTestId("dhikr-virtue")).toContainText("استُجيبَ له");
  await expect(sheet.getByTestId("dhikr-evidence").first()).toContainText("صحيح البخاري");
  await page.keyboard.press("Escape");
  await page.locator('[data-dhikr="1"]').getByTestId("dhikr-info-btn").click();
  await expect(sheet.getByTestId("dhikr-no-virtue")).toBeVisible();
  await expect(sheet.getByTestId("dhikr-not-reviewed")).toHaveCount(0);
  await page.keyboard.press("Escape");
  // A virtue is always shown in words: the hadith quoted, or the dhikr's own text when that is the hadith.
  await page.goto("/athkar/hisn/5");
  await page.locator('[data-dhikr="9"]').getByTestId("dhikr-info-btn").click();
  await expect(sheet.getByTestId("dhikr-virtue")).toContainText("سَترُ ما بينَ الجنِّ");
  await page.keyboard.press("Escape");
  await page.goto("/athkar/hisn/130");
  await page.locator('[data-dhikr="254"]').getByTestId("dhikr-info-btn").click();
  await expect(sheet.getByTestId("dhikr-virtue")).toContainText("الفضل في الحديث نفسه");
});

test("every dhikr card has an info button and a bookmark button", async ({ page }) => {
  await open(page, "/athkar/evening");
  const cards = page.getByTestId("dhikr-card");
  const n = await cards.count();
  expect(n).toBe(21);
  await expect(page.getByTestId("dhikr-info-btn")).toHaveCount(n);
  await expect(page.getByTestId("dhikr-bookmark-btn")).toHaveCount(n);
});

test("athkar bookmark: save, continue after reload, remove; Quran bookmarks untouched", async ({ page }) => {
  const quranBookmarks = [{ surahNumber: 2, verseNumber: 255, pageNumber: 42, surahName: "البقرة", createdAt: "2026-10-01T00:00:00.000Z" }];
  await open(page, "/athkar/hisn/27", { "quran.bookmarks.v1": quranBookmarks });
  const card = page.locator('[data-dhikr="92"]');
  await card.scrollIntoViewIfNeeded();
  await card.getByTestId("dhikr-bookmark-btn").click();
  await expect(card.getByTestId("bookmark-ribbon")).toBeVisible();
  await page.reload();
  await page.goto("/athkar");
  await expect(page.getByTestId("athkar-continue")).toContainText("أذكار الصباح والمساء");
  await page.getByTestId("athkar-continue-link").click();
  await expect(page).toHaveURL(/\/athkar\/hisn\/27\?resume=1$/);
  await expect(card).toBeInViewport();
  await page.getByTestId("remove-bookmark").click();
  await expect(card.getByTestId("bookmark-ribbon")).toHaveCount(0);
  await page.goto("/athkar");
  await expect(page.getByTestId("athkar-continue")).toHaveCount(0);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("quran.bookmarks.v1") ?? "null"));
  expect(saved).toEqual(quranBookmarks);
});

test("the continue row can remove the bookmark directly", async ({ page }) => {
  await open(page, "/athkar", {
    "quran.athkarBookmark.v1": { list: "sleep", n: 106, index: 7, offset: 0, savedAt: "2026-12-03T20:00:00.000Z" },
  });
  await expect(page.getByTestId("athkar-continue")).toContainText("أذكار النوم");
  await page.getByTestId("athkar-continue-remove").click();
  await expect(page.getByTestId("athkar-continue")).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("quran.athkarBookmark.v1"))).toBe("null");
});

test("Hisn al-Muslim works offline and never fetches its content from the network", async ({ page, context }) => {
  const external: string[] = [];
  page.on("request", (r) => {
    if (/hisnmuslim|dorar/.test(r.url())) external.push(r.url());
  });
  await open(page, "/athkar");
  await context.setOffline(true);
  await page.getByTestId("tile-hisn").click();
  await page.getByTestId("hisn-chapter-132").click();
  await expect(page.getByTestId("dhikr-card")).toHaveCount(1);
  await page.getByTestId("dhikr-info-btn").click();
  await expect(page.getByRole("dialog", { name: "فضل الذكر ومصدره" })).toBeVisible();
  await context.setOffline(false);
  expect(external).toEqual([]);
});

test("dark mode keeps the new screens readable (screenshots for review)", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  await open(page, "/athkar", {
    "quran.athkarBookmark.v1": { list: "evening", n: 86, index: 10, offset: 0, savedAt: "2026-12-03T20:00:00.000Z" },
  });
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.screenshot({ path: "node_modules/.shots/athkar-home-dark.png" });
  await page.goto("/athkar/hisn");
  await page.screenshot({ path: "node_modules/.shots/hisn-index-dark.png" });
  await page.goto("/athkar/evening?resume=1");
  await expect(page.locator('[data-dhikr="86"]').getByTestId("bookmark-ribbon")).toBeInViewport();
  await page.screenshot({ path: "node_modules/.shots/bookmark-dark.png" });
  await page.locator('[data-dhikr="86"]').getByTestId("dhikr-info-btn").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.screenshot({ path: "node_modules/.shots/info-sheet-dark.png" });
});
