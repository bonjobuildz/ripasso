# Ripasso: App Store readiness (Dec 30, 2026)

Branch `app-store`. Nothing here changes the live website on `main`.

## Status
| Area | State |
|---|---|
| iOS project (Capacitor 9, iPhone, portrait) | Done, in `ios-app/ios` |
| Content safe to ship | Done: original 120-card starter course. The Paul Noble deck stays web-only |
| Offline | Done: fonts bundled, no network calls |
| Native features (guideline 4.2) | Done: daily reminder (local notifications), native progress backup |
| Icon, launch screen | Done |
| Privacy manifest, encryption flag | Done |
| Privacy policy, support page | Written (`privacy.html`, `support.html`); live only once merged to `main` |
| Store listing, keywords, review notes, age rating, App Privacy answers | Done: `ios-app/store/listing.md` |
| Screenshots 6.9" and 6.3" | Done: `ios-app/store/screenshots/` |
| Build and upload | Ready: Xcode on a Mac, or the `iOS build to TestFlight` workflow |
| Device test | Not done: needs a Mac/simulator or a TestFlight install |

## Content and copyright
The current deck is built from *Learn Italian with Paul Noble* (Core Course Review booklet, © HarperCollins Publishers 2011, all rights reserved). The section notes reuse its teaching devices (the tomato / mosquito / Pluto endings, the Mario-Maria, paparazzi and A&E rules) and its card sequence. Shipping that in any App Store app, free or paid, breaks guideline 5.2.1 ("Don't use protected third-party material… without permission") and invites a takedown from the publisher. The name "Paul Noble" is also their brand (4.1(c)).

What changed: the iOS build uses a new course written for this app (`ios-app/content/starter-deck.js`). Common phrases like "Dov'è la stazione?" are not anyone's property; the selection, order, explanations and mnemonics are, so none of those were copied.

Separate risk: `main` publishes the Paul Noble deck on a public GitHub repo and site today.

## Monetization, honestly
- Education's top ranks belong to apps with large content libraries, marketing budgets and years of ratings (Duolingo, Babbel and similar). A solo flashcard app reaching #1 in Education is not a realistic plan. A realistic target is ranking for niche searches like "italian flashcards" and "spaced repetition italian".
- 120 cards is a starter course, not something people pay for. Launch free to collect ratings.
- Then add one non-consumable in-app purchase (for example "Full course", $6.99–9.99) once there are 500+ cards across A1–A2. Apple requires in-app purchase for unlocking content (3.1.1). Join the App Store Small Business Program for a 15% commission instead of 30%.
- Subscriptions only make sense with a steady stream of new content.

## Steps that are yours
1. Pick a distinct store name: "Ripasso" is already taken on the US App Store by another Education app.
2. Enroll in the Apple Developer Program ($99/year) and accept the agreements in App Store Connect.
3. Create the app record: bundle ID `io.github.bonjobuildz.ripasso`, your chosen name, SKU `ripasso-ios-001`.
4. Decide to publish `privacy.html` and `support.html` (merge them to `main`), so the URLs in the listing work.
5. Build and upload, either way:
   - Mac with Xcode 26: `cd ios-app && npm ci && npm run sync && npm run open`, then Archive.
   - No Mac: create an App Store Connect API key, add the 4 repository secrets listed at the top of `.github/workflows/ios-testflight.yml`, merge this branch, then run the workflow from the Actions tab.
6. Install from TestFlight and try it on your phone.
7. Fill in the listing from `ios-app/store/listing.md`, answer the age rating and App Privacy questions as written there, upload the screenshots, and submit for review.
8. For paid features later: Paid Apps agreement, tax and banking, Small Business Program.
