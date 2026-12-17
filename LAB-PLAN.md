# Card Vault LAB plan
## How each night starts (Jack, Dec 16: "adapt to where we are and advance us")
Jack changes the real app often, with GPT, Claude or by hand. The lab works on the real app, not a separate copy.
1. After merging main, read what changed since the last lab night: `git log` on main since the last Log date, the newest version section at the top of CLAUDE.md (grep "## Card Vault v"), and open PRs. Write one line in the Log: "Main now: vNN, <what changed>".
2. Check the backlog against main. Drop or rewrite any item the real app already does (grep docs/*.js for it first). Example: Dec 16 the lab built ask flags, but main has had `askChip` ("ask +X%") since v76, so that night duplicated work.
3. Pick ONE gap in the real app (docs/app.js, selling.js, movement.js, vault.css, index.html) that makes what Jack uses better, and build it there on lab/nightly. Measure it before and after. Separate lab pages (docs/lab.html) are only for measuring things like the paper log, not for features.
4. If someone else (GPT or another session) is working on the same area in an open PR, pick a different gap.
## Rules
Branch lab/nightly only. No main, PRs, deploys, workflows, app version. No eBay listing actions or Gmail. Never edit inventory/owner_listings/sale_costs/price_history. One measured change a night; keep only if all tests pass and score does not drop. No scraping eBay; new data source only after reading its terms (record URL + clause here).
## Scorecard
| Date | Doc row (stale / asks 20%+ off) | Paper snapshots | Graded 30/90 | Hold-vs-sell | Cards with range |
|---|---|---|---|---|---|
| 2026-12-16 (night 2) | 0 of 37 / 4 of 7 (Dec 16 row) | 37 | 0 / 0 | not shown yet (0) | 0 (real app On eBay: 4 of 7 shown, 1 tap; was 0 shown, 7 cards to read) |
| 2026-12-16 | 0 of 37 / 4 of 7 (Dec 16 row) | 37 | 0 / 0 | not shown yet (0) | 0 (lab ask flags: 4 of 7, matches row) |
| 2026-12-14 | 0 of 37 / 4 of 7 (Dec 13 row) | 0 -> 37 | 0 / 0 | not shown yet (0) | 0 |
## Best build so far
2026-12-16 night 2, real app: Sell > On eBay shows "4 of 7 asks sit 20% or more from the saved value" with a "20%+ off" chip that shows only those listings (Selling.askGap/askFlags in docs/selling.js, viewSell in docs/app.js, .ask-gap-bar in docs/vault.css). On top of the Dec 14 paper sell-or-hold log (lab/paper_log.py, docs/lab.html). The lab-page ask list (Dec 16) is a measurement only, not a feature: main already shows each ask via askChip, listingCard and listingsPanel.
## Backlog
1. DONE start: paper log. Next for it: grade sold cards from os/labscore-ebay-sales (Task storage tool not available Dec 14, Dec 16 x2); first 30-day grades Jan 13 2027.
2. Value range from sold-price spread: blocked: no permitted sold-price source. Waiting on Jack.
3. DONE 2026-12-16 night 2 in the real app (On eBay count + filter). Lab-page ask flags stay as a measurement cross-check only (lab ask_flags == Selling.askFlags == doc row, 4 of 7); never grow them into a feature.
4. Run `python3 lab/paper_log.py` nightly to add new unsold cards and grade due ones.
5. Grade sold cards on actual sale (needs os/labscore-ebay-sales).
6. RETIRED 2026-12-16 night 2: days listed and live/best offer already show per listing in main (listingCard age + builtPlanBlock; listingsPanel notes days listed). The new filter puts the flagged ones together.
7. Next real-app idea: on the "20%+ off" view, sort by days listed with no live offer first, so stale high asks lead. Check main first.
8. Coverage gap: tests/browser_movement.py needs the Python playwright module, missing in this runner (Dec 16 night 2: INCOMPLETE). Node Playwright covered the change instead.
## Nights without a kept change: 0
## Log
- 2026-12-16 night 2 (run 03:23 UTC Dec 17): Main now: v79 (167897b), unchanged since the earlier run. Reconciled: lab ask flags, item 3 and item 6 duplicated main's askChip/listingCard/listingsPanel, so item 6 retired and the lab list is measurement only. KEPT: On eBay tab gets a "N of M asks 20%+ off" line and a filter chip (real app files). Before: 0 shown, read 7 cards; after: 4 of 7 shown, 1 tap shows Mbappe +45%, LaPorta +42%, Rice/Taylor +30%, Cunningham +29% (matches doc row and lab ask_flags). Doc row unchanged 0 of 37 / 4 of 7. New selling test (edges, sold/unlisted/unpriced excluded). Tests: 53 py, 76 node, 5 lab pass. Node Playwright 320x690, 390x844, 466x677, 960x676, 1280x800 dark+light: 0 page errors, no overflow, background set, filter 7 -> 4 (first try overflowed 1-2px from chip-row gutter margins; fixed in CSS). tests/browser_movement.py INCOMPLETE (no Python playwright). Paper log 0 new, 37 total, 0 graded. Task storage db tool unavailable.
- 2026-12-16 (later, Jack in chat): the lab had drifted from the real app (main is v79). Added "How each night starts" above so every run adapts to main first and builds in the real app files. The scheduled task prompt itself can only be changed by Jack.
- 2026-12-16: KEPT. Item 3: ask_flags() in lab/paper_log.py writes asks to docs/lab.json; lab page lists asks 20%+ above/below saved value (4 of 7: Mbappe +44.9%, LaPorta +41.5%, Rice/Taylor +29.7%, Cunningham +29.3%; none below). New test (20% edge, sold/unlisted/unpriced excluded). Paper log rerun: 0 new, 37 total, 0 graded. Before/after: doc row unchanged 0 of 37 / 4 of 7; lab ask flags none -> 4 of 7. All tests pass (53 py, 75 node, 5 lab); Playwright 390/320 light+dark: no errors, no overflow, background set. Task storage db tool still unavailable.
- 2026-12-14: KEPT. Added lab/paper_log.py (append-only snapshots, one-time 30/90-day grades, fee math mirrors selling.js), lab/test_paper_log.py (4 tests), docs/lab.html + docs/lab.json. Snapshots 0 -> 37. All tests pass; Playwright 390/320: no errors, no overflow. Doc row and Task storage score unavailable/unchanged (doc tool worked; db tool missing).
