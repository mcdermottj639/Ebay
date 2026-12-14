# Card Vault LAB plan
## Rules
Branch lab/nightly only. No main, PRs, deploys, workflows, app version. No eBay listing actions or Gmail. Never edit inventory/owner_listings/sale_costs/price_history. One measured change a night; keep only if all tests pass and score does not drop. No scraping eBay; new data source only after reading its terms (record URL + clause here).
## Scorecard
| Date | Doc row (stale / asks 20%+ off) | Paper snapshots | Graded 30/90 | Hold-vs-sell | Cards with range |
|---|---|---|---|---|---|
| 2026-12-14 | 0 of 37 / 4 of 7 (Dec 13 row) | 0 -> 37 | 0 / 0 | not shown yet (0) | 0 |
## Best build so far
2026-12-14 paper sell-or-hold log (lab/paper_log.py, docs/lab.html).
## Backlog
1. DONE start: paper log. Next for it: grade sold cards from os/labscore-ebay-sales (Task storage tool was not available Dec 14); first 30-day grades Jan 13 2027.
2. Value range from sold-price spread: blocked: no permitted sold-price source. Waiting on Jack.
3. Flag asks 20%+ off value in lab app, display only (next).
4. Run `python3 lab/paper_log.py` nightly to add new unsold cards and grade due ones.
## Nights without a kept change: 0
## Log
- 2026-12-14: KEPT. Added lab/paper_log.py (append-only snapshots, one-time 30/90-day grades, fee math mirrors selling.js), lab/test_paper_log.py (4 tests), docs/lab.html + docs/lab.json. Snapshots 0 -> 37. All tests pass; Playwright 390/320: no errors, no overflow. Doc row and Task storage score unavailable/unchanged (doc tool worked; db tool missing).
