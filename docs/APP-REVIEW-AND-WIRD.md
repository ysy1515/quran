# App review and juz-based wird labels

The iOS rating row previously had an empty App Store URL and only showed a
coming-soon message. It now opens app `6767634410` with `action=write-review`
through UIApplication. The persistent web link points to the same page. Android
keeps its existing behavior until a real Play Store URL is configured.

Automatic iOS review requests use StoreKit, not a custom rating dialog. Since
the athkar update they follow these rules (`src/lib/appReview.ts`):

- A request is considered only right after an achievement: tapping «أتممتُ
  الأذكار» at the end of an athkar list, or completing a wird portion. Opening or
  resuming the app is never a reason to ask.
- Never on first use: at least 3 days since first use and 3 distinct days of use.
- Never while reading: if the achievement happens in the Mushaf or tafsir, it
  waits until the reader is closed, and is dropped after 10 minutes.
- At most 3 requests in any 365 days (Apple's own StoreKit cap), at least 14
  days apart (Apple's guidance of a week or two). This also satisfies the owner's
  rule of at most 3 a month and at least 3 days apart.
- Not within 30 days of the person opening the store page themselves.
- Every request is logged before StoreKit is called, and every achievement that
  the limits skipped is logged as deferred, in native Preferences
  (`quran.review.v1`). Reopening the app never repeats a request.

Only the native StoreKit request is used (`AppReview.requestReview`), never a
custom prompt or a "do you like the app?" pre-question. StoreKit itself may still
show nothing, and never shows it if the person turned rating requests off. Our
limits mirror Apple's (3 in 365 days, a week or two apart), so the app never asks
StoreKit more often than Apple would display.

Apple decides whether to display the request and does not expose whether the
person rated the app. The app records attempts and successful store openings,
never a fictional `rated` flag. Apple does not display the automatic request in
TestFlight; use an Xcode development build to test its actual appearance. The
manual App Store link remains available in TestFlight.

The app-owned Capacitor plugin is registered by `AppViewController` in the main
storyboard. Its Swift classes live in the existing compiled AppDelegate source,
and no new external package is required. It uses the active window scene and
supports the existing legacy AppDelegate window lifecycle.

Sources:
- https://developer.apple.com/documentation/storekit/requesting-app-store-reviews
- https://developer.apple.com/documentation/storekit/skstorereviewcontroller/requestreview()

## Wird labels

The four existing choices now read eighth, quarter, half and full juz. Their
internal IDs and sizes remain unchanged: 1, 2, 4 and 8 hizb quarters, producing
240, 120, 60 and 30 portions for a full Quran plan. The current-wird page also
shows the selected amount. Existing plans, progress and ayah boundaries are
preserved; the existing gap/overlap tests still cover all four plans.

## Verification and release checks

The complete local run passed 155 unit tests and 45 Playwright tests. After the athkar update (2026-12-03) it passes 200 unit tests and 58 Playwright tests.

- Unit tests cover review eligibility, duplicate-day counting, cooldowns,
  annual cap, platform restrictions, native failure and durable restoration.
- UI tests exercise the real Capacitor JS proxy with a mocked OS bridge for the
  manual store action, automatic request and reload suppression, all reminder
  switches, test alerts, and prayer schedule/cancellation.
- UI tests check all four juz labels and counts and restore a quarter-juz plan.
- Mobile web-assets build, Quran TypeScript and changed-file ESLint checks pass.

Windows cannot compile UIKit/StoreKit. Run `ios-verify-build` in Codemagic before
release to compile the native plugin and storyboard. Verify the manual store
link and real notification sound/arrival on the installed iPhone build. The
mocked OS tests do not prove physical-device delivery or the StoreKit dialog.
