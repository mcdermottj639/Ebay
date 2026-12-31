# Card Vault: release notes, v55 to v82

> **ARCHIVE / REFERENCE — not default context.** Moved word for word from the repo-root `CLAUDE.md` (d5b38f6) on December 24, 2026. Where this text and the root `CLAUDE.md` disagree, the root page wins.

> Open it when: you need to know why something is the way it is, or you touch a screen, offers, listings, value moves, the widget or net profit. New release notes go at the top of this file. Search first (`grep -n "word" claude-notes/release-log.md`), then read those lines.

## Card Vault v82 · December 31, 2026

Jack: "Ship it for the Card Vault lab", and "the saved card values are too low (3 of 4 flagged asks
drew offers at or above the saved value). Raise them." Ships the app part of `lab/nightly` at 156165e.

- Sell, On eBay: a count of asks 20% or more from the saved value, a "20%+ off" chip, and one line per
  flagged listing comparing its best email offer with the saved value and the ask at the time
  (`Selling.askFlags`, `offerEvidence`, `askEvidence`, `askAt`). Display only.
- Dates follow Jack's New York day in My numbers, and the card sheet writes dates in words.
- Values: of the three cards behind that line, CARD-0028 had already sold ($100 against a saved $69).
  The other two went up to the best offer on record: CARD-0024 $53 to $60, CARD-0029 $232 to $235. The
  fourth (CARD-0034) drew nothing above its value, so it stayed. No other card has offer evidence.
- An offer is not a sale, so both read EST with a `basis_note`, never REAL or PSA. `OFFER_RAISED` in
  `build_web.py` keeps CARD-0029's older recorded sales from pulling it back; a newer recorded sale
  takes over. Both are in `SKIP_SKUS`, so the weekly reprice leaves them alone. History rows are
  `correction`, so the step is not shown as the market moving.

## Card Vault v81 · December 25, 2026 (draft, waits for Jack's yes)

Keep your place while reviewing cards. An open card has Previous and Next (also swipe or arrow keys)
in the order of the list you came from: Inventory, On eBay, Sell plans and the Offer Desk. Back returns
to the same spot in the list. ChatGPT finished this on December 19 (#144); this is the same change on
v80. No price, value, listing or record changes. Not seen on a real iPhone.

<!-- original lines 5-75 -->
## Card Vault v79 · December 16, 2026

Full is the default wide layout. The former Automatic preference maps to
Full. Explicit Book, Split (top / bottom) and Compact selections persist.
Under 680 CSS px use the phone layout without changing the saved wide choice.
Keep the dark gold and light ivory themes, original scans and display case.

- Today and Inventory share movement history. Full opens the exact card from
  the gallery. Book and Split keep the linked inspector. Detail groups scan,
  value history, price evidence, owner tools and listing details. Mode changes
  keep the selected card and preserve any trial input.
- Only matched movement windows show change columns. Previous sources and
  archived prices use discrete points. Keep sold records out of the trial.
- The calculator calls Selling.saleBreakdown with a hypothetical price and a
  copy of the policy. Its temporary fee override never modifies storage, a
  listed price, plan, catalog or account. Preserve unknowns and exact cents.
- Results groups sales, collection mix and history. Full lets Sell, Buy and
  Results scroll as continuous documents. Research, fees, protections, source
  data and publishing workflows are unchanged. Only the app_version marker
  changes in the tracked catalog.
- Run node --test tests/*.cjs and python tests/browser_movement.py. Check
  Full, Book, Split and folded layouts, both themes, a source change, unknown
  costs, Back, the offline shell and untouched plans.

## Card Vault v78 draft · December 16, 2026 (ChatGPT)
The draft restores the v76 CV coin and black and gold finish across the newer
screens. Fresh installs use dark mode. A saved light preference keeps the ivory
palette. Keep the local fonts and the v78 offline shell.

The Clubhouse mode now functions as a player profile instead of only restyling
one slab. It totals the exact held records for the selected player, keeps an
unknown aggregate unavailable when none are valued, shows held/listed/valued
coverage, and opens Inventory with that exact player search in one tap.
- Display only. No inventory, price, movement, protection, transaction, research,
  publisher, schedule or private record changes.
- The selected slab, original scan, Inspect, saved value, Compare and Display
  case mode stay intact. The profile and Inventory use one exact held-card
  filter. Shared cards belong to the full recorded player label only. Editing
  the search switches to ordinary keyword matching and can find shared cards.
  Keep cents in both inventory layouts, ask tooltips and detail. Zero is a
  recorded amount and missing prices stay unavailable. Use gold and bronze in
  Results and copper for losses. Preserve the original team colors. The player
  shortcut returns to the original scan. The tracked catalog release marker
  matches the shell to avoid suggesting an older update.
- Validate exact-player grouping, unknown totals, compact/Book/stack/desktop,
  both themes, search/selection/scroll/Back, offline cache and release checks.
- Draft only. Claude must review the exact revision before Jack can authorize a release.

## Card Vault v77 · December 16, 2026 (ChatGPT)
The owner approved combining the Exhibit display case, Exchange analytics and
Clubhouse player view for release. This supersedes the v76 visual notes below.
- Today opens first on a fresh root launch. Keep deep links and active sessions.
  Each headline opens its contributing rows. Unknown profit stays unknown.
  Separate listed asks, saved references, reported sales, estimated net and payouts.
  Matched holdings uses the shared movement engine and its available-history window.
- Inventory pairs a gallery or list with the selected card, exact available photo,
  zoom, comparison, favorite and saved filters. Keep the original detail and
  My Numbers flows. Device preferences use cv-display-case and cv-duo-layout.
  Compact, Book and top/bottom can be selected from the masthead.
- Results opens interactive allocations, sale details and matched history.
  Sell uses the existing planner for hypothetical offers and costs. Buy links
  the research queue to supporting or missing evidence. Preserve all older tools,
  owner corrections, protection, the $10 movement rule and stale flags.
- Light default, remembered theme, local licensed fonts and scoped v77 cache.
  One public catalog cache key handles timestamped refreshes. No new financial
  feeds, actions, publisher changes, scheduled research edits or owner data.
- Check with node --test tests/*.cjs including test_exhibit, test_offer_desk
  and test_sw_cache, the existing catalog checks, build and browser journeys.
  Validate dark and light at 320, 390, 744 and 1280. Use hardware for hinge
  and status overlay verification when available.


<!-- original lines 82-690 -->
## Home Screen widget file - December 16, 2026 (Claude, draft PR)
`build_web.py` also writes `docs/widget.json` (`build_widget` + `check_widget`), served at
https://mcdermottj639.github.io/Ebay/widget.json. The Pages workflow rebuilds it on every
deploy, so it is git-ignored and never committed.
- **movers**: unsold non-merch cards whose latest `price_series` value is $25+, top 25 by
  the larger of the 7- and 30-day % change. A change compares the series point nearest 7
  days (within 3) or 30 days (within 10) before the latest. It is null with no such point,
  with a correction in the window, or when the value now comes from recorded sales (v51 rule).
- **listed**: the app's listed cards with ask, item ID, first listed time and the open eBay
  offer the app shows (selling.js `liveOffer`: amount and timing only; `expires_at` only when
  eBay stated one).
- **sold**: `summary.revenue`, `summary.sold` and the earliest sold date.
- Never: buyer names or handles, order or message details, Gmail IDs, cost, profit, fees or
  notes. `check_widget` refuses those keys and anything over 50 KB; `tests/test_widget.py`.

## Phase 3 layout - v76, December 11, 2026 (Claude)
Jack (layout rule Dec 11: numbers up top on first view, detail below; tested first in the Card Vault
LAB copy). Display only: no number, rule or data change.
- Today hero: "In the vault" beside "Sold so far" (`heroSold`, same figures as the Sold so far card;
  tapping it scrolls there). Under 520px the featured photo stack hides while Sold so far shows.
- Phone (<680px): the count tiles (All/Rising/Falling/Unchanged/Needs history) sit right under the hero,
  above the period picker and chart; labels may wrap. Wide screens unchanged.
- Movers: while no card moved `MIN_MOVE` or more, one line (`quietMovers`) replaces the two empty
  Top riser/faller boxes, with "▲ N rose / ▼ N fell" pills that open those filters.
- `askChip`: "ask +X%" on listed cards with a saved value (tile, row, sell review): (ask - value) / value.
- `keptBar`: a thin bar per sale in Sold so far = `netOf` / sale price; a loss shows in red.
- `charts.js`: when compact y labels repeat (e.g. $1K x3), whole dollars and a wider gutter.
- Release markers v76 (app.js, index.html, sw.js, data.json `app_version`; sw cache test updated).
- Not verified: a physical iPhone Duo. The LAB's Duo Book page split is not part of the real app.

## $10 minimum move - v75, December 11, 2026 (Claude)
Jack (tested first in the Card Vault LAB copy Dec 11, 320/390/Duo passed): a card counts as a
Top riser / Top faller only if its saved value moved $10 or more in the selected period.
- `MIN_MOVE = 10` and `bigMove(m)` in `docs/app.js`. Used by the Today leader tiles, `moverCards()`
  (so the Results "Value moves" panel and the "Value" items in the Latest ticker).
- No qualifying card: the tile says "No rise of $10 or more" / "No drop of $10 or more" and
  "N cards rose/fell by less than $10".
- Not changed: the Rising/Falling/Unchanged/Needs history filter counts (`movement.js` untouched).
- Release markers v75 (app.js, index.html, sw.js, data.json `app_version`; sw cache test updated).

## Apple size minimums - v74, December 2, 2026 (Claude)
Jack approved applying Apple HIG minimums (text >= 11pt, tap targets >= 44pt) to the live app.
- Every live `font-size` under 11px in `docs/vault.css` is now 11px (45 declarations, incl. `font:`
  shorthand and the `cqw` slab/placeholder text via `max()`/`clamp()` floors). Sizes >= 11px unchanged.
  `tests/test_font_minimums.cjs` fails if any `docs/` CSS/JS/HTML font-size can resolve under 11px.
- Tap targets: controls drawn under 44px get an invisible `::after` hit area (block at the end of
  `vault.css`); visuals unchanged. Left alone (already positioned, own `::after`, or clipped): `.tick`
  (ticker, overflow hidden), `.tm-tile` treemap tiles (absolute, adjacent), `.movement-method > summary`
  (own `::after`), inline text links inside notes.
- Price ladder SVG: viewBox width now follows the phone width (max 340) so its labels are not scaled below 11px.
- Release markers bumped to v74 (app.js, sw.js, index.html, data.json `app_version` only; no data change).
- Not verified: a physical iPhone Duo.

## Pricing compliance + net profit — v73, November 19, 2026 (Claude)
ACTIVE RULE — Buy Radar / sourcing / repricing research sources (owner-approved
2026-11-19). eBay denied Marketplace Insights (2026-07-15) and eBay's User
Agreement bans robots, scrapers and other automated access to its pages.
- **Allowed primary sold evidence**: owner-entered sold prices (app "It sold
  for", `manual_sales.csv`, `my_numbers.json`), the owner's own eBay sale emails
  in Gmail, and the owner's own orders via the official eBay Fulfillment/Sell
  APIs. Tag each sale `provenance`: `owner_manual`, `gmail_sale_email` or
  `ebay_fulfillment_api`.
- **Allowed active-listing data**: the official Browse API only (`radar.py`,
  `reprice.py`).
- **Forbidden**: fetching or browser-reading ANY ebay.com page (item `/itm/`,
  sold/completed `/sch/` searches, Product Research/Terapeak `/sh/research`),
  130point or any other scraped mirror. This applies to Claude, scheduled tasks
  and subagents. Supersedes the "Terapeak-first research order" below for
  automated research (the owner may still look things up himself and enter the
  price, which then counts as `owner_manual`).
- No paid data sources. Claude stays the sole Buy Radar publisher. Verified sold
  prices stay separate from EST estimates; an estimate never shows as a
  confirmed profitable buy.
- `buy_radar.py` `ALLOWED_PROVENANCE` / `provenance_problem`: a "primary" sale
  counts only with allowed provenance and a URL that is not an ebay.com page or
  130point. Otherwise it stays visible as `source_type: "unverified"` with
  `provenance_issue` (never deleted). `build_web._apply_provenance` applies the
  same rule to older radar snapshots at build time (2026-11-14 snapshot: 3 rows
  dropped from 1 primary to 0; none were qualified).
- **Net profit everywhere**: `summary.profit` (Est. profit, held cards with a
  cost, at saved value) and `summary.realized_profit` (sales with a known cost)
  now use the selling.js `saleBreakdown` math (fees on price + buyer-tax
  allowance, label, supplies; recorded label/fees win). `build_web._net_profit`
  mirrors it; tests pin Python == JS. Gross kept as `profit_gross` /
  `realized_gross`; `profit_soft_share` = share of the estimate (by value) on
  EST/asking. Shown in the Vault value sheet "Est. profit" section.
  Before → after (2026-11-19 data): Est. profit $1,451.20 → $1,047.40 net
  (19% on EST/asking); realized $742.55 → $492.28 net (5/5 sales costed).
- Grid "Est. cash profit" uses `Buying.profitTone` like the detail row: only a
  qualified row is green; a positive estimate on any other row is neutral.
- Stale banner (`Buying.staleness`): Buy Radar tab when the snapshot is >48h
  old; Today/Collection/Sell when `comps_as_of` is >8 days old.
- `SOLD_DISCOUNT` stays 12%: only 4 owner sales with a prior saved price (math
  in reprice.py comment); revisit at >=10 comparable card sales.
- Tests: tests/test_buy_radar.py (provenance), tests/test_build_web.py (net
  parity, soft share, snapshot guard), tests/test_buying.cjs (tone, staleness).

## Visual value movement — v72, November 13, 2026 (ChatGPT/Codex)
- Jack asked for rising/falling card values, week/month percentages and a more
  visual Inventory. Today and Inventory now lead with dated comparable-value
  charts, 1W/1M/3M/1Y/All, rising/falling cards, source-aware rows and grid cards.
- `docs/movement.js` calculates read-only changes ending at the latest recorded
  observation. A missing baseline/source, source overlay, correction or mismatch
  is unavailable, never zero. All starts after the latest reset. Approximate
  windows show their actual dates. Older-than-eight-day values remain historical.
- The total vault value is separate from the fixed comparable cohort in the
  chart; both coverage count and tracked dollars are visible. Adds/sales cannot
  inflate its percentage. Unchanged saved values do not prove a flat market.
- `build_web.py` retains history basis/applied flags, validates dates and values,
  preserves same-day corrections and keeps up to 730 observations. `reprice.py`
  now writes the applied basis with the applied price; thresholds are unchanged.
  All original inventory, owner records, historical CSVs and research are intact.
- Existing `cv-view-v60` preferences migrate without replacing owner stores.
  Detail periods follow back to Inventory; filters/layout/sort survive reload.
  Buy/sell permissions, offer plans and BIN + Best Offer drafts are unchanged.
- Browser gate: `.github/workflows/ui-checks.yml` runs Python/Node checks and
  `tests/browser_movement.py` on PRs/main, with screenshots as CI artifacts.
  Current publication status and final verification belong in Claudex. A version
  string here is not evidence of a completed deployment.

## Buying and listing progression — v71, November 11, 2026 (ChatGPT/Codex)
- Cross-app research, sources, design rules and the continuation sequence live in
  [`UX_REVIEW.md`](UX_REVIEW.md). Next app: Portfolio Dashboard, then Caddie HQ,
  then Jarvis. Read current Claudex handoffs and latest main before future work.
- `docs/buying.js`: read-only PSA 10 / exceptional-profit presentation,
  freshness demotion, family matching, cash-vs-adjusted money, filters and prefs.
  Preserve Python evaluator decisions and source rows; a search photo is not
  exact identity evidence. No threshold or owner-data change in this release.
- Buy Radar/Targets: compact photos/numbers, full source/economics review,
  search/category/sport filters, remembered views and device-local Track.
  Unverified target examples are labeled; unknown profit remains unknown.
- Individual BIN + Best Offer drafts follow selling plans with the owner's
  price prefilled; estimates reuse `Selling.lotQuote`. Drafts save inside
  `cv-selling-v1`, count in the badge and sort first. Existing listed/sold cards
  cannot enter the new-listing path. No listing, offer or purchase is submitted.
- `cv-buy-v1` stores buying prefs/shortlist; `cv-journey-v1` session state keeps
  navigation/search/scroll context. Browser Back closes sheets; refreshed card
  links retain a parent route. Old owner/offer/lot stores remain intact.
- Card details distinguish gross profit and saved asking snapshots. Release
  assets/cache and inline build include the new helper at v71.
- v70 was deployed and live-checked first. v71 keeps the closing backdrop until
  browser Back completes, preventing a rapid next-card tap from being dismissed
  by the previous close. Reproduced and verified the rapid card-switch sequence
  and refreshed-detail Back behavior in the browser.
- Checks: 39 Python + 36 Node tests (seven buying tests), JS syntax, catalog,
  regenerated-data preservation, 320/390px + desktop dark/light browser flows.
  Physical iPhone/Steam Deck not tested. Publication/live evidence is recorded
  in the shared handoff, separately from these implementation checks.

## Courtyard redemption intake — November 5, 2026 (Claude, data only)
- Courtyard redemption invoice #321548 (2026-11-04, $9.80 shipment fee split
  $3.26/$3.27/$3.27) → three cards shipping to Jack, not yet received:
  - CARD-0035 1972 Topps #200 Roger Staubach RC PSA 4 — cost $103.26, provisional est $150.
  - CARD-0036 2020 Select Concourse #61 Justin Jefferson Red Die-Cut PSA 10 — cost $103.27,
    provisional est $100 (Courtyard price; no exact sold comp yet).
  - CARD-0020 (existing Zenith Stroud PSA 10) — owner confirmed it is the redeemed card;
    cost filled $53.27, value unchanged.
- To do on arrival: add PSA cert numbers; refresh both provisional values with exact sold comps.
- Validation: check_catalog, build_web, 38 Python + 28 Node tests.

## Email offers + built plans — v69, November 9, 2026 (Claude)
Jack (chat, Nov 9): "Offer info on cards we have listed on eBay needs to be getting
to card vault when it's passed from emails", chose **"Show in app"** for offers, then
"I don't like me having to build the plans in the app I want them built so I can
review. Use the offers to help with planning as well as other info."
- **Data**: `data/owner_listings.json` listing events gain type `offer_received`
  {event_id `<item>:offer_received:<occurred_at>`, occurred_at (email notification
  time, ET offset), item_id, price, currency, source `ebay_offer_notification_email`,
  optional `expires_at` (ISO with offset, only when it can be worked out) and
  `expires_note` (the email's own wording)}. `build_web._owner_listings` fails closed
  on any other key or a non-positive price.
- **Privacy rule, superseded for emailed offers (Jack's choice, Nov 9)**: the offer
  AMOUNT and TIMING are public data now, like asks and costs. Still never anywhere:
  the buyer's name/handle/feedback, order or message details, Gmail IDs. The v65
  private offer-plan import (device-only `cv-selling-v1`) is unchanged and, when a
  card has one saved, it wins over the email offer.
- **Engine (`docs/selling.js`)**: `emailOffers`, `liveOffer` (listed + not expired;
  no `expires_at` = live 48 h from the email), `bestOffer`, `builtPlan(card,
  assumptions, now)`. Starting rules, shown on the card: offer >= saved value ->
  "Consider accepting"; below -> "Consider a counter" at the midpoint to the ask
  rounded to $5, never under the saved value; no saved value -> "Review before
  deciding"; no room to counter -> "Hold your price". Net/profit reuse `lotQuote`
  with the saved selling-cost rates; unknown cost never becomes profit. `planFor`
  returns key `offer` (label "eBay offer $N") for a live email offer.
- **UI (`docs/app.js`, `.built-plan`/`.bp-*` in vault.css)**: the built plan (offer,
  expiry, Accept vs Counter net tiles, reasons, folded "How this plan is built",
  "Respond on eBay" link) shows at the top of Today's Next moves, on the Sell plan
  card and on the On eBay listing card. Ended offers show as "Best offer so far".
  Nothing accepts, counters, declines or messages anyone.
- **Feed (automated since Nov 10, 2026)**: the scheduled task "Card Vault offer relay"
  (created Nov 10 at Jack's tap, 4 runs a day: 7:43 AM, 12:43, 5:43, 10:43 PM ET)
  reads eBay offer emails and books `offer_received` events through a data-only
  `book/` PR (same gates as the eBay bookkeeper). Nov 9–10 it did not exist yet
  (creation was refused by a permission check), so the first four were booked by
  hand from Gmail on Nov 9: CARD-0034 $100 (Oct 31) and $160 (Nov 1), CARD-0024
  $60 (Nov 4), CARD-0029 $220 (Nov 9).
- Validation: check_catalog, build_web, 39 Python + 29 Node tests, node --check on
  docs/*.js. Playwright at 390x844 dark and 320x690 light (clock set to Nov 9
  11:30 PM ET): plan renders on Today, Sell and On eBay, scrollWidth == innerWidth,
  no page errors (only the sandbox's blocked Google Fonts request). Physical iPhone
  not tested.

## Net profit + money split — v68, November 2, 2026 (Claude)
LIVE: PR #98 squash-merged as main ef2b97d at Jack's "Merge" (00:39 ET);
both Pages runs succeeded; live data.json reports v68. Physical iPhone not checked.
Jack (iPhone screenshot of Results, v67) chose: fill in Net profit, fix the bar
chart, check the numbers.
- **Chart**: the v64 three-column waterfall (its red "You paid" bar hung from
  the top) is replaced by one stacked bar + legend: You paid / eBay fees /
  Shipping + supplies / You kept, each with amount and share. `moneySplitHtml`
  in app.js; Today's "Sold so far" uses the compact form. Styles: v68 block at
  the end of vault.css (`.money-bar`, `.ms-*`, `.seg-fee`, `.seg-ship`).
- **Engine** (`selling.js`): `saleBreakdown(c, policy)` and
  `moneySplit(cards, policy)`. Policy = `data.radar.policy` (buy_policy.json):
  fee 13.25% cards / 13.6% merch (eBay "most categories"; Sports Mem is not the
  trading-card row) on price × (1 + 8% buyer-tax allowance) + $0.40; label =
  recorded value else $8 ($16 over $500); $2 supplies. A missing purchase cost
  keeps net null (never zero). Legend marks every estimate "est.".
- **Data**: new `data/sale_costs.json` — outbound costs read from eBay emails
  only (label, label_source, fees, fees_source; no buyer/order details).
  build_web validates it and attaches `sale_costs` to sold cards only.
  Recorded 2026-11-02: CARD-0021 $7.08, MERCH-0002 $9.66, MERCH-0003 $32.20.
- **Ledger rows** show "+$X gross" (muted) and "≈$Y net" (green).
- **Costs from receipts (Jack: "If u have a receipt use the receipt")**: eBay
  purchase receipts in Gmail replaced owner-entered costs, in inventory.csv
  (sheet wins) AND my_numbers.json (so no stale $50 lingers):
  CARD-0021 Pollard $63 → **$63.04** (2025-01-12: 55 + 4.28 ship + 3.76 tax);
  CARD-0026 LeBron/Wemby $50 → **$55.25** (2024-10-09: 46 + 5.95 + 3.30);
  CARD-0033 Hurts $50 → **$244.16** (2025-01-02: accepted offer $225 + 4.58 +
  14.58 tax; listing titled #TR-JAH /249, Authenticity Guarantee — any later
  grading cost not included; Jack confirmed 2026-11-02 00:39 ET it is the same
  card he sold).
  No single-item receipt found for MERCH-0002/0003 (TikTok Shop orders are
  mixed boxes), so their owner-stated $50 stays. Results now: paid $462,
  net ≈$491 (41%). tests/test_owner_listings.py pins $63.04.
- Still open: summary.realized_profit in build_web treats a blank cost as $0
  (Results does not use it).
- Validation: 38 Python + 21 selling + 7 charts Node tests, node --check,
  catalog, build. Playwright 390 light/dark, 320 light (no device cost), 1280
  dark: no overflow, no page errors; numbers hand-checked (fees $176.25,
  shipping+supplies $74.94; net $690.81 before receipt costs, $491.36 after). Asset
  markers ?v=68 in index.html/manifest/sw.js SHELL.
  Physical iPhone not tested.

## Lower bottom bar — v67, October 29, 2026 (Claude)
Jack (iPhone screenshot, light theme): "Move bottom bar down". The phone dock
pill ended ~42pt above the screen edge (8px + the ~34pt home-indicator inset).
- `.dock` bottom padding is now `max(8px, calc(env(safe-area-inset-bottom) - 14px))`
  and `.dock::before` bottom `max(6px, calc(env(safe-area-inset-bottom) - 16px))`:
  the pill overlaps the home-indicator zone but ends ~18pt above the edge,
  clear of the indicator bar. Desktop rail unchanged; `measureNav()` unchanged
  (it reads the dock's real height).
- Validation: 37 Python + 27 Node tests, node --check app.js/sw.js. Playwright
  390x844 with the safe-area inset substituted as 34px: v66 pill 42px above the
  bottom → v67 18px (buttons 44 → 20); dock flush to the viewport; page content
  still ends above the dock; no overflow; no page errors. Physical iPhone not tested.

## Pinned ticker — v66, October 29, 2026 (Claude)
Jack: "make the ticker at the top of the page and make it permanent so even
when I scroll it's there."
- The "Latest" ticker left the Today view and now lives in `#tickerSlot` inside
  a new sticky `.masthead` wrapper with the top bar (`shell()`), on EVERY tab.
  `.topbar` is no longer sticky itself; `.masthead` is (`top:0; z-index:30`).
- `pinTicker()` runs from `render()` and rebuilds only when the ticker's text
  changes, so switching tabs does not restart the scroll. `ticker()` and
  `tapeEvents()` are unchanged; taps still open the card sheet.
- Removed the Today-only grid placement (`.today > .ticker`) and the old
  negative-margin ticker rules. Reduced-motion fallback unchanged.
- Validation: 37 Python + 27 Node tests, node --check app.js/sw.js, catalog,
  build. Playwright 390 dark / 320 light / 1280 dark: ticker top stays at 57px
  (phone) / 72px (desktop) after scrolling Today, Inventory and Results; no
  horizontal overflow; no page errors; same ticker node after a tab switch; a
  tick opens the card sheet. data.json changed only by version/generated time.
  Physical iPhone not tested.

## Private offer plans — v65, October 29, 2026 (Claude)
Jack routed the CARD-0026 offer-plan integration from ChatGPT/dot to Claude
(Claudex Ebay handoff, 02:54 ET) and chose to build it now (10:14 ET). Engine
from dot's generic code package (Drive, 02:56 ET), UI ported by hand onto v64.

- **Engine (`docs/selling.js`, dot's patch applied unchanged)**: strict
  `card-vault-offer-plan` / schema 1 envelope (`parseOfferExchange`,
  `exportOfferExchange`), `normalizeOffer` (USD only, unknown fields rejected,
  explicit-offset timestamps only), `offerDeadline` (no countdown without a
  confirmed timezone), `offerQuote` (reuses `lotQuote`; any null assumption keeps
  net/profit unknown). `planFor` returns key `offer`, which ranks first.
  20 Node selling tests (13 old + 7 new).
- **UI (`docs/app.js`)**: Import entry on Sell and under Next moves on Today;
  `openOfferImport` → preview inside `openSellPlan(c, offer)`; save requires the
  "I checked" box; Cancel / Escape / tab change discard the preview
  (`setTab` now closes an open sheet; `showWorkspaceModal` keeps the original
  focus target when one sheet replaces another). Offers chip on Sell, offer amount
  on the review card, offers counted in Reviews due. "Fill blanks with my saved
  selling costs" is an explicit owner action, never automatic. Styles: `.offer-*`
  block at the end of `docs/vault.css`.
- **Privacy rule**: offer terms live only in `cv-selling-v1` on the device
  (`plans[sku].offer`). Never in my_numbers.json, inventory, docs/data.json, the
  comparison feed or this repo. The JSON travels only through the private Claudex
  handoff. An import in an agent's browser does not reach Jack's phone.
- **No marketplace action**: nothing accepts, counters, declines, messages a
  buyer, edits a listing or records a sale. The scenario cost basis never edits
  the inventory cost; minimum net stays null until the owner sets it.
- Validation: 37 Python + 27 Node tests, node --check app.js/sw.js, catalog,
  build. Playwright (local server, real CARD-0026 plan in a throwaway browser):
  38/38 checks covering malformed / wrong-format / unknown-SKU / listing-mismatch /
  sold-card rejection, unreviewed save, cancel, Escape, tab change, exact-cents
  quote after filling costs, persistence across reload, other plans/lots/unknown
  fields preserved, export round-trip, remove-only-offer, corrupted-offer
  recovery, no external requests, no overflow on all five screens + sheet at
  320 dark / 390 light / 1280 dark. Physical iPhone not tested.

## Gold vault reimagine — v64, October 29, 2026 (Claude)
Jack, on the v63 Today screen: "This colors gross and these visuals are cheap
and shitty… scrap it and complete reimagine… easy to scan things where I can
click for information… numbers always supported by visuals and deeper
analytics… a gold plated card business… pop and feel alive." v64 replaces the
v61/v62 ink/cobalt/coral identity completely. Selling math (selling.js), buying
gates, the Terapeak-first research order, data files and the storage keys
`cv-selling-v1`, `cv-view-v60`, `cv-mydata` and `cv-gh-token` are unchanged.

- **Identity**: black-and-gold vault. Dark is the default whatever the phone's
  system setting (`cv-theme-v64`; the sun button opts into ivory light; the
  app always sets `data-theme` itself). Big Shoulders (display) + Manrope (UI
  and every number) from Google Fonts; sw.js keeps them in `card-vault-fonts`.
  One loud element: gold foil on the vault value and the slab plates. Ordinal
  ramps (tiers `--t1..3`, pricing source `--c1..4`) were checked with the
  dataviz validator in both themes; up/down/warn are status colours with text.
- **Files**: `docs/vault.css` replaces styles.css + workspace.css (deleted).
  `docs/charts.js` (`window.CardVaultCharts`, UMD, tested by
  `node --test tests/test_charts.cjs`) draws every chart at its true pixel
  width via `hydrate()` in app.js: area (crosshair, arrow keys, table twin),
  sparkline, squarified treemap, Pareto, scatter, bar list, stacked bar, meter.
  Load order selling.js → charts.js → app.js; build_web inlines vault.css and
  all three into output/preview.html. Release markers are all v64.
- **Shell**: phone = sticky bottom dock (v45 rule: sticky inside the
  flex-column body, never fixed); ≥1000px = fixed top-centre pill. measureNav
  and updateBanner depend on that. The v61 numbered-nav rules are superseded;
  still never a left rail.
- **Card art**: graded = slab with a gold label plate, raw = toploader, merch =
  frame; autos/numbered get a refractor edge. A graded card WITH a photo shows
  the photo alone in a 3:5 window (the photo already is a slab). Placeholders
  are team-colour art faces with gold initials, kept under photos so a slow or
  blocked photo never shows black. Tiles share a 3:5 shelf (`.slab-stage`);
  all-merch grids get `.flat`.
- **Today**: vault hero (plate, foil value with count-up, value-over-time area
  chart with hollow re-pricing dots, chips → filtered Inventory), the "Latest"
  tape, Next moves tiles (bundle / on eBay / reviews / buy radar, each with a
  visual), Top of the vault rail, Where the money is (treemap sized by saved
  value, tier legend → Inventory tier filter, table twin), Sold so far (paid vs
  profit split). Tapping the value opens a breakdown sheet. The tape lists only
  real, priced, dated events: owner sales, live owner asks, recorded comps from
  the last 90 days (one per card, its latest day) and genuine value moves —
  never a forecast.
- **Inventory**: tier stacked bar (tap to filter), All/Cards/Merch, search,
  sort, grid/list, filter chips. Default layout grid; a saved layout is honoured
  only from prefs written by v64 (`v: 64` inside cv-view-v60).
- **Card sheet**: slab, value block (saved value + basis sentence, You paid
  meter, profit, eBay ask vs value meter), Price picture (v63 ladder; its
  history row is suppressed here), Value history chart, then the existing
  listing / market / your-numbers / comps boxes, list-this-card, links, folded
  specs. Desktop is two panes (360px side). Every v29–v48 My-numbers ID and
  behaviour is unchanged.
- **Sell / Buy**: segments with counts, plan-state chips, review cards with a
  mini ladder (recorded sales, saved value, your ask), listing cards with an
  ask-vs-value meter. Buy Radar and Targets logic untouched; status stamps
  (BUY CANDIDATE / DO NOT BUY / RESEARCH ONLY / REJECTED) keep their caps.
- **Results**: P&L waterfall + KPIs, sales dumbbells (solid = sold, hollow =
  paid), concentration (Pareto), pricing-source stack, sport/grade bars, asks
  vs saved values, value moves, collection map (readiness sorting aid, never a
  timing forecast; table twin), vault value history, purchase-cost meter.
- **Honesty fixes**: (1) build_web no longer emits `prev_price` for a card whose
  value now comes from owner-recorded sold prices (`est_price` set) —
  price_history tracks the older estimate, so the chip compared two sources
  (the v51 rule). That removed false chips on Richardson ▼72%, Purdy ▲46%,
  Cunningham ▲8% and Bijan ▼6%; covered by tests/test_build_web.py. (2) Tile,
  row and plan-sheet trend lines draw only the stretch since the last
  correction, and nothing for overlaid cards; the card's Value history chart
  keeps the full line with re-pricing dots plus a note on overlaid cards.
- **Open data question for Jack (not changed)**: CARD-0032 Purdy's $900 value
  rests on one owner-entered comp dated 2021-09-10 (my_numbers.json, saved
  2026-10-24) — before the 2022 card existed. Selling.soldRows already ignores
  it as evidence, but build_web's overlay still prices the card from it. Get the
  real date from Jack before changing anything.
- **Copy**: the UI says "saved value" (= saved reference, never a live quote);
  sentence case; no emoji labels in the card sheet; no middle-dot meta strings
  in new UI.
- **Validation**: 37 Python + 20 Node tests (13 selling + 7 charts), node --check
  of app.js/charts.js/sw.js, catalog check, build. Playwright QA with the real
  fonts at 390 dark/light, 320 and 1280: all five screens, card sheet, vault
  sheet, plan with a live target, lot builder and draft, list layout, merch,
  crosshair tooltip, treemap tap, tier filter — no horizontal scroll, no page or
  console errors; reduced motion stops the tape and animations. Physical iPhone
  not tested. Preview artifact (republish output/preview.html to it):
  a private link, left out

## Restored visuals — v63, October 28, 2026 (Claude)
Jack said the v60–v62 redesign "lost so much visuals". v60 left `viewValue` and
`viewSalesMap` defined but unrouted, so their charts vanished. v63 brings the
visuals back inside the v61/v62 ink/cobalt/coral identity; data, selling math
and the Terapeak-first research order are unchanged.

- **Selling plan sheet → Price picture** (`priceLadder` in app.js). One axis with
  every recorded sale (filled = inside the 90-day evidence window, hollow =
  older context), plus labelled REF / LIST / TARGET / COST / ASKS markers. The
  TARGET marker redraws live as the owner types. One factual sentence compares
  the listing (or target) with the 90-day sale range; it never recommends.
  ASKS is the last saved ACTIVE asking median from price_history.csv — label it
  as asking, never as sold. Saved-reference history sparkline underneath.
- `Selling.soldRows(c, now)` (selling.js) is the single source for the ladder
  AND `soldEvidence`, so the dot count always matches "N recorded sales in the
  last 90 days". Node test added (13 total).
- **Inventory rows**: ▲/▼ chip vs the previous saved reference + a saved-reference
  trend sparkline (`invTrend`). The chip and line can disagree (week change vs
  since-first-point); both are labelled saved references, not market quotes.
- **Results → `resultsVisuals()`**: value by sport and by grade bars, Collection
  map (the old Sales Map scatter, `quadrantMap` + `sellScore`, relabelled as a
  readiness sorting aid — not a sale-timing forecast), and Reference movers with
  sparklines. Do not reintroduce "Prime to sell" wording.
- **Bug fix**: v60 put the Buy Radar header (`.pr-overview`) on a light surface
  while keeping its old cream text — "0 ready to buy" and the counts were nearly
  invisible in light mode. It is now a cobalt score panel.
- **Bug fix**: inventory search row overflowed a 320px phone by ~5px.
- Ladder/legend classes are prefixed `k-` because legacy styles.css owns `.list`.
- Validation: 35 Python + 13 Node tests, JS syntax, catalog check, build; browser
  checks of all five screens at 390px light/dark and 320px (no horizontal
  scroll, no page errors), plan sheet with live target input. Physical iPhone
  not tested. data.json changed only by version/generated time and the build's
  normal daily history point.

## Collector exchange visual identity — v61, October 28, 2026
Jack rejected v60 because its layout and feel repeated Golf Hub. This correction
supersedes v60's green/sage dashboard identity; the sell-first features remain.

- Use an ink/white/cobalt collector-exchange design with a coral lot ticket,
  heavy editorial type, mono numeric labels, softened corners and restrained ruled lists.
- v62 owner correction: compact iPhone masthead; opaque safe-area shell; rounded
  controls and coral ticket; full-width snapping collection cards; legible filters.
  This supersedes the prior sharp-edge requirement.
- One sticky masthead and horizontal numbered navigation on phone AND desktop.
  Never restore the left navigation rail, green promotional hero or rounded
  dashboard panel stack. Today is a collection spread with owned-card photography,
  a batch-selling ticket, individual review queue and recorded-sale strip.
- Keep all five destinations, existing selling engine/calculations, saved plans,
  drafts, combined inventory filters/sorts, buying gates and historical data.
  Device storage keys remain cv-selling-v1, cv-view-v60 and cv-mydata.
- Present plan rows as compact rows and inventory as list/catalog layouts.
  Light/dark themes share the new identity. Preserve visible keyboard focus,
  dialog focus handling, 16px phone form inputs and reduced-motion support.
- App/icon/manifest/cache/data marker all use the v61 release. The checked-in
  data marker must match app.js: both Pages paths can deploy this repository.

Validation: all 35 Python and 12 Node tests passed; app/service-worker syntax,
catalog and build checks passed. Browser checks covered all five screens at
320px, 390px inventory sorting, desktop and dark theme, lot preparation/proceeds,
and Terapeak-first research controls in plans and targets. Source records and
selling math are unchanged. Physical iPhone was not available for testing.

### Standing sold-comparison research order — HISTORICAL (superseded v73)
SUPERSEDED 2026-11-19 for any automated or Claude-run research: never fetch or
browser-read ebay.com pages (Product Research, sold search, item pages) or
130point — see "Pricing compliance — v73" at the top. Kept for context only:
Always use Terapeak / eBay Product Research BEFORE eBay public sold/completed
search when researching comparable prices, resale value or selling timing.
Terapeak is the primary comp-check source; eBay sold is the fallback when Product
Research is inaccessible or lacks useful exact matches. Explicitly record that
limitation before using the fallback. Never imply Product Research was checked
without direct authorized source evidence. Match year/set/player/card number/
parallel/serial/grader/grade and check actual accepted Best Offer price.
Existing recency/identity/qualification rules remain; no automated repricing.

`compResearchLinks` renders the primary Product Research link and a collapsed
fallback across card details, selling plans, target details and buy research.
The links open the owner's seller session: the static app does not automatically
fetch or verify Terapeak data. Do not relabel saved evidence as Terapeak evidence.
Official source: https://www.ebay.com/help/selling/selling-tools/research?id=4853
Both existing card research tasks were updated in place to follow this order;
their schedules and other instructions were preserved.

## Sell-first product and UI overhaul — v60, October 27, 2026
Jack explicitly chose Today as the home screen, selling owned inventory as priority
one and profitable buying as priority two. Lower-value cards should be unloaded in
lots; higher-value cards need balanced profit/speed and individual timing decisions.
The design is an iPhone-first premium dashboard with a full desktop layout.

- Five primary destinations: Today / Sell / Inventory / Buy / Results. Old Targets,
  Drafts and Sales Map routing resolves into the corresponding new workspace.
- `docs/selling.js` owns pure, offline selling calculations. `docs/workspace.css`
  supplies the v60 design system after the retained legacy component stylesheet.
  Load selling.js before app.js; both new assets belong in the service-worker shell
  and the build_web.py inline preview. Maintain all release version references.
- Today prioritizes lot building and individual reviews, then qualified buys. Review
  urgency sorts categorically before reference value. A user-set review date is a
  review prompt, never a market-timing forecast or a background notification.
- Lots default to raw, unlisted cards with positive saved reference <= $25 and no
  known cost above that limit. $5/$10/$25/$50 cutoffs are owner-adjustable. Graded,
  auto and numbered items require explicit opt-in below the same cutoff. Sold,
  listed, merch, unknown-price and higher-cost items stay excluded; individual
  hold/list/target/date plans also protect a card. Saved lots reserve their SKUs
  from other new lot suggestions. No inventory is marked sold by saving a draft.
- Group by sport/brand/set; user selects exact cards and chooses their price.
  Drafts contain an <=80-character title with complete athlete names, itemized
  description, photo/condition checklist and an editable cost scenario. Never
  mistake combined card references for a recommended or guaranteed lot price.
- Lot net proceeds use the saved policy's fee tiers, per-order fee, buyer-tax
  allowance, promotion allowance, shipping and packaging. Assumptions are editable
  and labeled. Profit stays unknown until every acquisition cost is known; explicit
  zero cost is distinct from an empty cost. No campaign or actual eBay action runs.
- Individual plans store hold/review/list preference, target, review date and notes.
  Recorded comps exclude future, invalid, duplicate, >90-day and pre-card dates;
  they still require exact identity/grade verification, never become automatic
  sell signals. Actual listing asks stay separate from saved price references.
- New plans/lots are stored in `cv-selling-v1` on the current device. New inventory
  filters/layout preferences use `cv-view-v60`; existing `cv-mydata`, costs/sales,
  one-tap save credentials, owner listings, buying gates and schedules are unchanged.
  Do not claim these new local plans sync across devices or trigger notifications.
- Inventory combines search (including card numbers), sport/type/status filters,
  deterministic numeric sorts and grid/list layouts. Unknown costs sort last.
- Results separates sale revenue, known-cost gross profit and actual confirmed net.
  Missing fees/shipping never become zero. Date-only sale records preserve their
  New York calendar date; historical years remain visible.
- Validation: 35 existing Python tests; 12 new Node selling tests with
  `node --test tests/test_selling.cjs`; JS syntax, catalog validation and rebuild.
  Browser acceptance at 320/390 CSS-pixel frames and desktop: five-screen routing,
  combined filters and numeric sorting, lot pricing/save/reopen, review-date priority,
  buy-only default. Canonical cards, summary, targets, radar and all source data
  preserved; generated data changes are version/timestamp only. No new market scan.
- Shared Claudex write was blocked by automatic approval review during this work;
  do not assert handoff sync until an authorized connector write/readback succeeds.

## Visual Targets — v59
Jack wants both Targets and Buy Radar very visual and scannable. Targets now uses category tiles with counts, player/set search, sport filter and compact PSA 10 cards with one-tap listing links. Search ceilings and long explanations stay in details; they are never labeled buy recommendations. Preserve the buy-opportunities-only default and all existing grade/profit rules.

## Buy Radar visual pricing and PSA 10 focus — v58, October 27, 2026
Jack asked: "Whats the card listed for. What do we think we can sell for. Less words more visuals."
- Radar cards lead with **Listed for → Expected resale**, then a separate estimated
  after-cost profit/loss strip. Purchase tax/shipping total sits under listing price.
  The sell estimate comes only from the existing evaluator; absent estimates stay
  a dash with "Need sold comps". Low-confidence scenarios stay labeled. Never turn
  a single reported guide sale into an expected resale or profit number.
- Show concise player/spec/grade, RESEARCH ONLY / DO NOT BUY / BUY CANDIDATE / REJECTED, a short
  decision line and hold scenario. Detailed sources, explanations, max buy/offer
  limits, exact cents and all cost assumptions are collapsed underneath.
- Compact scan counts and filters replace the explanatory wall of text. Coverage,
  original observation times and policy remain available under scan details.
- Jack then narrowed discovery to PSA 10s, except unusually large, easy-profit
  opportunities. All 36 discovery queries now specify PSA 10. Other grades stay
  hidden unless fully qualified with $300 adjusted profit AND 50% return, a reviewed
  hold <=30d, exact primary sold evidence and all usual condition/seller/budget
  gates. This operational default makes his exception concrete; it is no guarantee
  of liquidity. An SGC/BGS 10 is not a PSA 10. No buys/offers are automated.
- `grade_scope` is psa10, exception or outside_focus. Preserve original identities
  and checked_at in research; never relabel a PSA 9 observation as PSA 10. The
  snapshot keeps excluded history; the normal app view shows only PSA 10s and
  qualifying exceptions. Collection values and owner listing/sale records unchanged.
- Jack clarified that a losing candidate must not lead Buy Radar. The default
  view is qualified buy opportunities only. Research and rejected cards require
  an explicit view selection, with unmistakable non-recommendation headings.
  "PASS" was ambiguous; losing rows say "DO NOT BUY". The cost-adjusted outcome
  names time/risk and separately shows the estimated cash result.
- v58 final visual review: missing profit distinguishes missing resale, unknown
  purchase costs and unavailable listings. A sold card with a resale estimate must
  not incorrectly say its resale estimate is missing.
- Keep service-worker shell query versions in sync with app/index/cache version.

## Owner listing/email reconciliation — v55, October 27, 2026
Jack explicitly authorized updating the app from his eBay listing/sale emails and
adding this logic to the EXISTING `Card pricing for Jarvis` task
`6ad6bb03dd488191ac456b3d21e1501e`. Keep its Tuesday/Friday evening cadence.
This narrowly supersedes that task's old repository/inventory read-only rule:
owner listing/sale bookkeeping may be published; comparison research must still
never automatically reprice cards or edit live eBay listings.

- Read full genuine eBay confirmation emails (sender `ebay@ebay.com` observed).
  Search listing, revision, sale/payment, ended/cancelled/refunded notices; ignore
  saved-search alerts, recommendations and purchase emails about other sellers.
- Match eBay item ID, exact identity, grade/parallel/serial and known SKU. Follow
  the item link or known owner photos if a title is truncated. Do not guess new
  cards, quantities, a sale, or a zero price. Ambiguous matches remain pending.
- `data/owner_listings.json` schema 1 keeps per-SKU item URL, owner asking price,
  currency, last email-confirmed status/time and append-only events. Deduplicate
  by item ID + event type + original event time. Keep old events on relisting.
  Review event chronology; an older listing email cannot reopen a sold item.
  Query with at least 7 days overlap from last processed events; paginate all
  matches. Do not advance the baseline for unread/unprocessed pages. If no
  changes, do not commit timestamp-only updates or add Claudex acknowledgements.
- Keep owner asking prices separate from `inventory.csv.asking_price` (legacy
  market-value field), price_basis, market comps and price history. Merely listing
  an item is not market evidence. `build_web.py` exposes `owner_listing` for the
  card popup; it never uses its asking price in valuation or profit calculations.
- Set inventory `listed=yes` for confirmed listings. For actual owner sale/payment
  confirmations, record `sold_price`/`sold_date`, clear listed, preserve quantity
  and history. Dates use America/New_York. Buyer paid is not settled payout.
  Owner sales never belong in `manual_sales.csv` or my_numbers.sales (comps).
  Preserve owner costs and my_numbers overlays; only fill/update from explicit
  owner evidence. Keep unknown fees/shipping/net profit null, never invent them.
  Refund/cancellation needs evidence of final disposition before restoring stock;
  retain event history and flag unresolved inventory state for review.
- Preserve any newer owner edits, sold status, unrelated inventory and sourcing.
  Existing listings with no new email are not automatically expired or sold.
  Do not publish raw emails, Gmail IDs, buyer names/addresses, order IDs or tokens.
- Validated initial records: CARD-0032 listing 336866450901 $2500;
  CARD-0026 336866470596 $250; CARD-0029 336866522689 $300;
  CARD-0021 336866460070 sold/paid $100 on 2026-10-27, owner cost $63.
  Best Offer preference is owner-reported; email alone did not verify that switch.
- Run unittest suite, catalog check, JS syntax and build_web.py; review preservation
  of market values, comp history and unrelated inventory. Publish branch/PR/main,
  verify served data/version. Use handoff skill for meaningful changes. Never
  buy, send offers/messages or create/revise live listings from this workflow.


