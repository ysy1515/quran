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

The build copy came from the MIT-licensed mirror
`YousefAsalya/Islamic-Pro-azkar-API` (raw GitHub file), because the container
cannot reach hisnmuslim.com. Every row was then compared with the official
hisnmuslim.com API, chapter by chapter, using SHA-256 hashes of
`chapter|id|repeat|text` and of every chapter title:

- All 132 titles and 266 of 267 rows matched exactly.
- Chapter 86 differed: the mirror held item 198 there, the official API holds
  item 197 «((وَلَكَ)).». The official item was applied.
- No text, diacritic or count was edited after that. Unit tests pin the final
  hashes:
  - rows: `cd980be0757d227e0bc4c07149adcb6129f1d4fc5d22ef5337710f434eb484ac`
  - titles: `df0ade4507b0f687f98d4f661bb180983bd3993fc284bed82210db520655b8b1`

### Counts

The count badge follows the source's `REPEAT` field, with two documented
exceptions where the text itself states the count and the API says 1:

- Items 83, 130 and 148: the badge shows the count written in the text (7, 3, 7).
- Items 66, 106, 114 and 138: the text states a varying count, so the badge says
  «العدد في النص».

### Licence (not verified)

hisnmuslim.com publishes the API with no stated terms of use. The author's
permission for free redistribution of this edition was **not verified**, and
Wikisource lists the book as a text of unknown source status. The mirror's MIT
licence covers the mirror's code, not the book. Before a store release, confirm
the redistribution permission with hisnmuslim.com or the publisher.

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

`src/data/hisn/virtues.ts` holds the reviewed evidence. Quotes and gradings come
from the Dorar hadith encyclopedia (dorar.net), checked 2026-12-03, and each
grading is attributed to the scholar who gave it.

- Reviewed: 74 athkar (all of morning/evening, sleep and after-prayer, and the
  istighfar, salah and isti'adhah sections).
- Established specific virtue: 31 of them (for some, the virtue is in the text
  itself, such as 219–223 and 254–261).
- A virtue hadith exists but is weak or disputed: 75 (the extra wording), 80, 81,
  83, 87 and 98. The sheet says «لم نثبت فضلًا خاصًا…» and shows that hadith
  separately as not established, with its grading.
- Reviewed with no specific virtue: the exact sentence
  «لم نثبت فضلًا خاصًا لهذا الذكر من المصادر التي راجعناها», plus the source.
- Not reviewed yet (the other 193 athkar, including 265 and 266 in the Praise
  section): the sheet says the evidence has not been reviewed yet and shows only
  the book, chapter and number. It never claims a review that did not happen.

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
