# Card Vault: Buy Radar sourcing rules in full

> **ARCHIVE / REFERENCE — not default context.** Moved word for word from the repo-root `CLAUDE.md` (d5b38f6) on December 24, 2026. Where this text and the root `CLAUDE.md` disagree, the root page wins.

> Open it when: you touch Buy Radar, targets, sold evidence or the buying limits. Search first (`grep -n "word" claude-notes/sourcing.md`), then read those lines.

<!-- original lines 691-752 -->
## Current sourcing rules — v58, October 27, 2026
Jack approved a profit-only side business radar, expanded targets, and first runs.
He then approved replacing the overstrict purchase-price tiers with hold-based hurdles.
These rules supersede the historical asking-median radar/Great Value notes below.
- `data/buy_policy.json` is the authoritative cost/hurdle configuration. Both dollar
  profit and ROI must pass AFTER selling fees, purchase tax/shipping, promotion
  reserve, outbound costs, contingency, owner time and capital allowance. Before
  income tax. Rates other than the sourced non-Store fee schedule are labeled
  assumptions; confirm the actual account/checkout costs before buying.
- 36 discovery targets in `data/watchlist.csv`, football first but basketball and
  baseball included. Eight Downtown/Kaboom searches (22%), plus autos, rookies,
  other inserts and established names. Discovery price cap is NOT a buy ceiling.
- `src/ebaytools/buy_radar.py` is the standard-library evidence/economics engine.
  Exact normalized identity includes grade, serial denominator, auto and relic.
  Three deduplicated primary sold prices <=90d, newest <=30d, reviewed condition,
  seller history, <=48h observed availability and known shipping are required to
  qualify. Secondary-only or two-sale ceilings are explicitly provisional.
- `data/buy_research.json` stores reviewed evidence (v73: new primary sales need
  allowed `provenance`; no ebay.com page or 130point reads). Keep sale IDs, URLs,
  accepted-price status and source type. Asking/guide prices NEVER become resale
  estimates. Default resale scenario = lower of lower-quartile sold price and
  90% of median. No rarity multiplier, grading-upgrade or price-growth assumption.
- `radar.py` now does Browse discovery WITHOUT the old asking-discount gate, then
  evaluates saved/reviewed evidence. Unreviewed API matches remain research only.
  Run `python radar.py --evidence-only` explicitly to re-evaluate saved research;
  this does NOT fetch new listings. Without API keys/dependencies, default exits
  without overwriting the snapshot. Failed queries and incomplete coverage show.
- Normal all-in cap $500; >$500 individual exception review, >$1000 premium
  watchlist only. Default 90-day holding scenario is NOT a sale-time prediction.
  Supported 1–30d: $75 AND 25%; 31–90d: $100 AND 30%; 91–120d: $150 AND 35%.
  These apply after all allowances. >120d stays research. No price-tier cliffs.
  Holds shorter than 90d require hold_reviewed=true, a rationale and HTTPS sources;
  otherwise the evaluator uses 90d. Sales frequency alone is not time-to-sale.
- v54 renders the scan hero/counts as a separate DOM element (the shared `el`
  helper returns one root); browser acceptance covers the counts and filters.
- Sourcing refresh automation `Card Buy Radar` is enabled Tuesday/Friday evenings
  America/New_York, up to 12 rotating target families, at most 3 Downtown/Kaboom.
  It updates reviewed evidence and the tested sourcing snapshot only; notify for
  new qualifying candidates or a blocker requiring Jack, not routine no-buys.
- New schema-v2 Buy Radar shows zero qualified honestly, pass/research/excluded
  reasons, detailed math, source links and stress case. Qualified cards expire
  client-side after 48h too. Targets explain discovery bands without made-up prices.
- Updated public sample: 13 observations / 12 search families; 0 qualified.
  Added Amon-Ra rookie autos, DeVonta autos, Judge and Jordan. The original nine
  observations retain their actual dates. One primary Jordan sale is documented,
  but no candidate has the three primary sales required. See snapshot diagnostics
  and run_log, not zero buys alone, to assess evidence and coverage gaps.
- `python radar.py --check-connection` performs a redacted read-only readiness/probe
  without writing the snapshot. No production keys were available in this runner;
  do not infer access in other runtimes. Default discovery rejects sandbox data.
  A Browse connection does not establish Marketplace Insights/sold-history access.
- SportsCardsPro/PriceCharting remains a secondary public reference. No paid API
  subscription or integration was added. API docs offer current estimated values,
  not historical sold records; generic grade 9 is not a PSA-specific comparable.
  API/CSV internal-use licensing requires review before any public-app embedding.
  Sources: https://www.sportscardspro.com/api-documentation and
  https://www.sportscardspro.com/sportscardspro-premium?f=menu .
- Keep collection-price research and repricer separate. Never buy, bid, submit an
  offer, change listings or collection prices from this workflow.
- Validate: `python -m unittest discover -s tests -v`, `node --check docs/app.js`,
  `python radar.py --evidence-only`, `python build_web.py`, catalog preservation.


