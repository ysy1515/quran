# Hisn al-Muslim, athkar virtues and the athkar bookmark

## Text source

- Book: «حصن المسلم من أذكار الكتاب والسنة», Sa'id ibn Ali ibn Wahf al-Qahtani.
- Edition used: the Arabic edition published by hisnmuslim.com through its API
  (`https://www.hisnmuslim.com/api/ar/husn_ar.json` for the index and
  `/api/ar/{chapter}.json` for each chapter). Retrieved 2026-12-03.
- File: `artifacts/quran/src/data/hisn/hisn-al-muslim.json`, bundled with the app,
  so it works fully offline.
- Contents: **132 chapters and 267 athkar**, numbered 1–267 in the book's order.

### How the text was verified

The container that builds the app cannot reach hisnmuslim.com (the network policy
blocks it), so the comparison was run in a browser on the owner's device, which
can. The steps:

1. The build copy came from the MIT-licensed mirror
   `YousefAsalya/Islamic-Pro-azkar-API` (raw GitHub file).
2. In the device browser, all 132 chapters were fetched from the official API
   (`https://www.hisnmuslim.com/api/ar/{chapter}.json`) and hashed there with
   SHA-256: one hash per row (`chapter|id|repeat|text`), one per chapter title,
   and one per raw response.
3. Only the hashes were brought back and compared with the bundled file.
   First pass: all 132 titles and 266 of 267 rows matched. Chapter 86 differed:
   the mirror held item 198 there, the official API holds item 197
   «((وَلَكَ)).». The official item was applied.
4. Second pass, 2026-12-03 23:39 UTC, after all edits: **267 of 267 rows and 132
   of 132 titles identical** to the official API. The pinned hashes are:
   - rows: `cd980be0757d227e0bc4c07149adcb6129f1d4fc5d22ef5337710f434eb484ac`
   - titles: `df0ade4507b0f687f98d4f661bb180983bd3993fc284bed82210db520655b8b1`

Evidence files:

- `docs/hisn/hisn-comparison.csv`: one line per dhikr with the official and app
  repeat value and the first 16 hex digits of SHA-256 of the text, from each side.
- `docs/hisn/verify-comparison.mjs`: recomputes the app side from the bundled
  file and checks it against the CSV (`node docs/hisn/verify-comparison.mjs`
  prints «267 match, 0 differ»).
- Unit tests pin the whole-book hashes above, so any later edit of a letter,
  diacritic or count fails the tests.

What this proves: the app's text is byte-identical to what hisnmuslim.com
publishes. It does not compare against a printed copy; hisnmuslim.com is the
site linked to the author's edition, and the archive.org scan (below) was used for
the licence page, not for a letter-by-letter check.

### Counts

The count badge follows the source's `REPEAT` field. All 267 items were read
for a count written in the text. Where the text states the count and the API
says 1, the badge follows the text (the text itself is never changed):

- Items 83, 119, 130 and 148: the badge shows the count written in the text
  (7, 3, 3, 7).
- Items 31, 66, 67, 106, 114, 138, 195, 217, 236, 239 and 243: the text gives
  several counts, or a count for only part of it, so the badge says «العدد في
  النص» instead of a single number.
- Reviewed and left as the source has them: 69 (33, the source's REPEAT),
  254, 255 and 258 (the count is part of the virtue hadith, which the source
  already reflects), and 248, 249 and 253 (hadith that describe the Prophet ﷺ's
  practice, shown once).

### Licence

The author's own permission is printed on the copyright page of the book. The
42nd edition (Ramadan 1441 / July 2020, Riyadh) is scanned on archive.org
(<https://archive.org/details/a1544n>). Its OCR text, read on 2026-12-03, gives
the permission approximately as «…إلا لمن أراد طبعه وتوزيعه مجاناً بدون حذف أو
إضافة أو تغيير فله ذلك وجزاه الله خيراً» (the OCR is imperfect; the scan is the
reference).

So the author allows free printing and distribution, without deletion, addition or
change. How the app fits that:

- The app is free and the dhikr texts and counts are unchanged (hash-verified).
- The app shows only the athkar, not the introduction or footnotes, and it
  regroups some items into daily sections. The full book view keeps the book's
  order and chapters.
- The permission does not mention digital or app distribution explicitly.

hisnmuslim.com publishes the API with no stated terms of use. The mirror's MIT
licence covers the mirror's code, not the book. **Recommendation before a store
release:** ask the author's office or hisnmuslim.com for written confirmation that
app distribution with the athkar only is covered. Until then this is the closest
permission available, not a confirmed licence.

Other copies consulted: Arabic Wikisource (حصن المسلم), IslamHouse and the PDF
published by the Saudi Ministry of Islamic Affairs (risala.prh.gov.sa).

`rn0x/hisn_almuslim_json` (no licence, no diacritics) was read only as a pointer
to the book's footnotes; none of its data is in the app.

## Athkar sections

Every section now references Hisn al-Muslim items, so a dhikr has one text and
one count everywhere (`src/data/athkar.ts`):

| Section | Items |
| --- | --- |
| Morning | chapter 27, without item 97 (evening only) |
| Evening | chapter 27, without items 93, 94, 95 (morning only) |
| Sleep | chapter 28 |
| After prayer | chapter 25 |
| Istighfar | 79, 96, 196, 248–253 |
| Praise | chapters 130 and 131 |
| Salah on the Prophet ﷺ | 53, 54, 98, 219–223 |
| Isti'adhah | 97, 138, 146, 216, 247 |

The old app-only texts were replaced by the book's wording. Items that were not
in the book, or carried a wrong attribution, were removed (for example a bare
«صلى الله عليه وسلم ×100» and an isti'adhah attributed to the wrong collection).
No saved user data referenced the old item ids. Morning and evening now show the
book's single wording with its bracketed evening variant.

## Search

`searchHisn()` matches chapter titles and texts. Matching ignores diacritics,
tatweel and punctuation, and unifies alef forms, ى/ي, ة/ه, ؤ and ئ. Every word of
the query must match. The displayed text is never normalised.

## «فضل الذكر ومصدره»

`src/data/hisn/virtues.ts` (daily sections) and `virtues-rest.ts` (the rest of
the book) hold the reviewed evidence. Quotes and gradings come from the Dorar
hadith encyclopedia (dorar.net), searched in the device browser on 2026-12-03,
and each grading is attributed to the scholar who gave it. The author's footnote
references were used only to find the right hadith.

- Reviewed: **all 267 athkar** (a unit test checks every number).
- Established specific virtue: 73, each with the words of the hadith that state
  it (or a note that the virtue is in the dhikr's own text) and `scope` saying how
  far it applies, for example item 31: the virtue in Muslim 601 is for the short
  opening takbir said once, not for the threefold repetition or the isti'adhah.
- A virtue hadith exists but is weak or disputed: 75 (the extra wording), 80, 81,
  83, 87, 98, 177, 209 and 265. The sheet says «لم نثبت فضلًا خاصًا…» and shows
  that hadith separately as not established, with every grading found, on both
  sides where scholars differ.
- Reviewed with no specific virtue (the rest): the exact sentence
  «لم نثبت فضلًا خاصًا لهذا الذكر من المصادر التي راجعناها», plus where the
  dhikr's wording is narrated and its grading. Mawquf reports are labelled as such
  (for example 118, 129, 130, 160, 168, 225).
- Item 145 (congratulating on a newborn): no marfu' hadith with this wording was
  found on Dorar; the sheet says so and gives no grading.
- The "not reviewed yet" text is kept only as a fallback; no dhikr shows it now.

General virtues are never attached to a specific dhikr, and no generated text is
shown as hadith.

## Athkar bookmark (الفاصل)

- Key `quran.athkarBookmark.v1`, its own key, kept in native Preferences on
  iOS/Android (`DURABLE_KEYS` in `persistence.ts`), so it survives closing and
  updating the app. Quran bookmarks and other data are untouched.
- Saves the list (section or Hisn chapter), the dhikr number, its index and the
  scroll offset inside it.
- «متابعة الأذكار» on the athkar tab opens the list at that position; the bookmark
  can be removed there, on the card, or with «إزالة الفاصل».
