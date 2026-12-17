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
| 2026-12-16 | 0 of 37 / 4 of 7 (Dec 16 row) | 37 | 0 / 0 | not shown yet (0) | 0 (lab ask flags: 4 of 7, matches row) |
| 2026-12-14 | 0 of 37 / 4 of 7 (Dec 13 row) | 0 -> 37 | 0 / 0 | not shown yet (0) | 0 |
## Best build so far
2026-12-16 ask flags on the lab page (lab/paper_log.py ask_flags, docs/lab.html), on top of the Dec 14 paper sell-or-hold log. All tests pass.
## Backlog
1. DONE start: paper log. Next for it: grade sold cards from os/labscore-ebay-sales (Task storage tool was not available Dec 14); first 30-day grades Jan 13 2027.
2. Value range from sold-price spread: blocked: no permitted sold-price source. Waiting on Jack.
3. RETIRED 2026-12-16: duplicated the real app askChip (v76). Possible real-app version: a "4 of 7 asks 20%+ above value" count on Sell that opens those listings; check main first.
4. Run `python3 lab/paper_log.py` nightly to add new unsold cards and grade due ones.
5. Grade sold cards on actual sale (needs os/labscore-ebay-sales; Task storage db tool unavailable Dec 14 and Dec 16).
6. Lab page: show each flagged ask with its days listed and any live offer, so a high ask with no offers stands out.
## Nights without a kept change: 0
## Log
- 2026-12-16 (later, Jack in chat): the lab had drifted from the real app (main is v79). Added "How each night starts" above so every run adapts to main first and builds in the real app files. The scheduled task prompt itself can only be changed by Jack.
- 2026-12-16: KEPT. Item 3: ask_flags() in lab/paper_log.py writes asks to docs/lab.json; lab page lists asks 20%+ above/below saved value (4 of 7: Mbappe +44.9%, LaPorta +41.5%, Rice/Taylor +29.7%, Cunningham +29.3%; none below). New test (20% edge, sold/unlisted/unpriced excluded). Paper log rerun: 0 new, 37 total, 0 graded. Before/after: doc row unchanged 0 of 37 / 4 of 7; lab ask flags none -> 4 of 7. All tests pass (53 py, 75 node, 5 lab); Playwright 390/320 light+dark: no errors, no overflow, background set. Task storage db tool still unavailable.
- 2026-12-14: KEPT. Added lab/paper_log.py (append-only snapshots, one-time 30/90-day grades, fee math mirrors selling.js), lab/test_paper_log.py (4 tests), docs/lab.html + docs/lab.json. Snapshots 0 -> 37. All tests pass; Playwright 390/320: no errors, no overflow. Doc row and Task storage score unavailable/unchanged (doc tool worked; db tool missing).
