# CLAUDE.md — working notes for this repo

Guidance for Claude Code when working in this project. Keep this file current.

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

## What this is
A spreadsheet-driven toolkit for running a **sports-card + merch business on
eBay**, built for a **non-technical owner**. The owner mostly edits a CSV and
sends card photos; Claude does the rest (cataloging, pricing, drafting,
listing, deal-finding). Python 3, standard-library-first, no framework.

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
  https://claude.ai/artifact/D5C875EfpKoMA1p1d68AQW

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

## Standing rules (owner-set — always follow)
1. **Be the efficiency tracker.** Proactively fix minor title/logic/data issues
   the moment you notice them — don't wait to be asked. Note what you fixed.
2. **Our visuals lead.** Make our own dashboard / Buy Radar / search look great;
   don't just defer to Alt or other apps. Show the owner a rendered preview when
   you change how something looks — **always via the Artifact tool (a hosted URL
   they tap), NEVER as a sent .html file.** The owner's phone previews raw HTML
   files without running JavaScript, so an attached preview shows only a blank
   dark screen. `output/preview.html` carries a `<title>`, so it publishes as an
   Artifact directly (republish the same path to refresh the same URL).
3. **Always update this CLAUDE.md** as part of any change — treat it as part of
   the definition of done, same as committing code.
4. **You (Claude) do the merges.** The owner does not merge PRs — when work is
   ready, take it all the way to `main` yourself (open the PR and merge it),
   then tell the owner it's live. Don't leave a PR waiting on the owner to click
   Merge. (Standing permission to merge to `main`.)

## Also remember
- Owner is **non-technical**: keep commands simple, explain plainly, avoid jargon.
- **Never commit secrets.** `.env` holds eBay keys and is git-ignored. Keys/tokens
  go in `.env` only, never in chat, code, or commits.
- Cataloging + drafting + dashboards work with **no eBay connection**. Only
  pricing, listing, Buy Radar, and search need API keys.
- Prefer **eBay's own data** as the price source of truth (Browse for active,
  Marketplace Insights for sold). Card Ladder / Alt have no usable public API.
- After changing anything the owner sees, rebuild affected output
  (`make_drafts.py`, `dashboard.py`) and, when useful, send a preview.
- Commit + push to the working branch after meaningful changes.

## How to run (owner-facing)
`python3 run.py` = friendly menu. Or individual commands:
| Command | Does | Needs keys |
|---|---|---|
| `check_catalog.py` | validate + summarize inventory | no |
| `make_drafts.py` | build eBay titles/specifics/descriptions | no |
| `dashboard.py` | build `output/dashboard.html` | no |
| `get_comps.py` | pull eBay prices per card | yes |
| `reprice.py [--dry-run]` | safely refresh asking prices from comps + log history | yes |
| `find_deals.py` | Buy Radar: watchlist deals under market | yes |
| `radar.py` | Buy Radar snapshot for the app's 🔎 tab (writes `data/radar_snapshot.json`) | yes |
| `search_deals.py "query" [price]` | Alt-style value search | yes |
| `create_listings.py [live]` | preview / publish listings | yes (live) |
| `check_ebay_login.py` | verify the SELLING user token works (lists nothing) | yes |
| `get_user_token.py` | mint a NEW selling refresh token (consent flow, menu 10) | app keys only |

## Architecture
- `data/inventory.csv` — the catalog (one row per card). Master source of truth.
  Sales-tracking columns (v11): `listed` (yes = live on eBay), `sold_price`
  (filling it marks the item SOLD and moves it from inventory value to
  revenue), `sold_date`. `Card.is_listed()`/`is_sold()` in catalog.py.
- `data/watchlist.csv` — cards the owner wants to BUY (feeds Buy Radar AND the
  app's Targets tab via `build_web._targets`). Columns: label, query,
  fair_value, alert_below, notes, **`sport`** (football/baseball/… — Buy Radar
  sorts football-first). Owner preference: premium **$100–$1000** cards,
  **football preferred**, baseball OK — so rows target graded/parallel/auto
  versions that naturally list in that band (raw base RCs are too cheap).
- `data/manual_sales.csv` — REAL sold prices the owner SAW OTHERS GET (sku,
  date, price, note) — comps, not the owner's own sales (those go in
  inventory.csv's `sold_price`/`sold_date`). The workaround for eBay denying
  the sold-comps API. Fed two ways: the
  owner types them into the app's card popup (**✍️ My numbers**, v29) and taps
  "Send to Claude" (a pre-filled claude.ai message — parse lines like
  `CARD-0019 — cost $55` into inventory.csv's `cost` column and
  `CARD-0019 — sold for $150 on 2026-07-28` into this CSV, then rebuild +
  ship), or Claude appends rows directly when the owner reports a sale in
  chat. `build_web._manual_sales` bakes them into each card as `my_sales`;
  committed, starts as just a header row.
- `data/my_numbers.json` — the SAME data, written by the app itself via the
  **one-tap GitHub save** (v31): `{"costs":{sku:$}, "sales":{sku:[{d,p,n}]}}`.
  Doesn't exist until the owner's first in-app save; `build_web._my_numbers`
  merges it with manual_sales.csv (sales deduped on date+price) and overlays
  its costs onto blank inventory costs before the money math. Either file
  works — Claude edits the CSV, the app commits this JSON. Never put secrets
  in it (it's committed + its numbers are public in docs/data.json anyway).
- `data/price_history.csv` — per-SKU price observations appended by
  `reprice.py` (date, price, basis, median, count, applied). Committed, so the
  app's Movers panel + week-over-week ▲▼ chips (`build_web._price_changes`,
  card `prev_price`) survive rebuilds. Doesn't exist until the first reprice.
- `reprice.py` — conservative auto-repricing: exact-match comps only, ≥3
  listings, moves >35% are flagged not applied, <1% ignored; never touches
  merch, sold items, or the hand-priced broad-match SKUs in `SKIP_SKUS`.
  Exits 1 with a plain message when keys are missing (safe under cron).
  **A weekly Routine (Mondays ~9am ET, fresh session) runs it, then `radar.py`
  (folded in 2026-07-23 — before that no radar Routine existed and the Buy Radar
  snapshot went stale), rebuilds, and merges to main — it needs
  EBAY_APP_ID/EBAY_CERT_ID/EBAY_ENV as environment variables in the Claude Code
  environment settings (there's no .env in fresh cloud containers; config.py
  reads os.environ, so env vars just work). ⚠️ The 2026-07-20 firing produced
  no branch/PR/data — a silent failure; the prompt now tells the run to always
  end with an explicit note on failure. If a Monday passes with no "Weekly
  reprice" PR on main, check `list_triggers` last_fired and re-run by hand.**
- `src/ebaytools/`
  - `config.py` — loads `.env`, sandbox/production hosts, key checks.
  - `catalog.py` — load/validate/summarize inventory; `Card` model + flags
    (`is_rookie/is_auto/is_graded/is_relic`, and for merch `is_merch/is_card/
    is_authenticated`). The `item_type` column splits cards from merch: blank/
    "card" = trading card; anything else (Jersey, Framed Jersey, Ball, Photo…)
    = merch. Merch reuses `grader` as the COA authenticator (Beckett/JSA/etc.)
    and leaves card-only columns blank. Validation requires different fields
    per kind (REQUIRED_CARD vs REQUIRED_MERCH).
  - `titles.py` — offline title/specifics/description builder, branches on
    card vs merch. Card title priority: year, brand, set, player, #, **grade,
    AUTO, RELIC, /serial** (value flags kept high so they survive the 80-char
    trim), RC, parallel, insert, team. Merch title: player, Autographed,
    item_type, team, "<authenticator> COA", year. `_collapse_words` drops
    repeated adjacent words.
  - `ebay_auth.py` — OAuth app token (public) + user token (selling).
  - `comps.py` — pricing. Prefers real SOLD comps via Marketplace Insights
    (`_search_sold`), auto-detecting access with `_sold_available()` (probed once
    per run) and transparently falling back to active Browse listings when the
    scope isn't granted. Public `sold_available()` lets owner-facing scripts show
    which source is live. `broad_query_for` widens niche queries that return 0.
  - `deals.py` — Buy Radar `scan()` + Alt-style `search()`; `value_rating()`
    maps discount→Great/Good/Fair/Over-market (3/2/1/0 bars).
  - App Collection tab: a **Cards / Merch** segmented toggle, then Cards group
    into collapsible **price tiers** ($100+, $25–100, $5–25, $1–5, Under $1,
    Unpriced) with Under-$1 + Unpriced collapsed by default (keeps bulk commons
    out of the way); Merch groups by `item_type`. Filtering within Cards is a
    **Filter popup** (a bottom-sheet, `openFilter`/`#filterWrap`, not a scrolling
    chip row) with single-select facets: All, Sport, Graded, Raw, Autos,
    Non-Autos, Rookie, Numbered (`matchFilter`). The `.filterbtn` shows the
    active filter + a Clear. `state.bucket`/`state.collapsed`/`state.filter` drive it.
  - Dashboard/search HTML: theme-aware via CSS variables. Light default,
    dark via `@media prefers-color-scheme` (auto) or a manual sun/moon toggle
    (`data-theme` attr + localStorage). Keep both themes working on any UI edit.
    Dashboard can be published as a private URL with the Artifact tool (a
    snapshot — republish to the same file path to update; external image
    thumbnails are blocked by the Artifact CSP, so live Buy Radar images only
    show in the local file).
  - `lister.py` — 3-step publish (inventory item → offer → publish), dry-run default.
    `image_urls_for(card)` auto-attaches the card's live-site photo
    (`docs/img/<SKU>.*` → `https://…github.io/Ebay/img/<SKU>.jpg`, base overridable
    via `SITE_IMAGE_BASE`) so eBay listings carry images. Cards without a photo
    list with no image — eBay requires ≥1 photo, so photograph before going live.
- Top-level `*.py` = thin owner-facing commands. `run.py` = menu (menu option
  **9** = `check_ebay_login.py`, **0** = quit).
- `check_ebay_login.py` — owner-facing check for the **user token** (selling).
  Mints a user access token from `EBAY_USER_REFRESH_TOKEN` via
  `ebay_auth.user_token()` and reports ✅/❌ in plain English; also flags any
  missing business-policy IDs needed for a real listing. Lists nothing. This is
  the "did my one-time consent work?" button after minting the token per
  docs/01 Step 3. NOTE: the eBay App ID/Cert/ENV are already present as env vars
  in this cloud environment, so adding `EBAY_USER_REFRESH_TOKEN` as an env var
  here is enough to enable listing from the cloud (no local .env needed).
- `docs/` (also holds the web app) — **Card Vault PWA**, the "real app" (à la
  the owner's Sports-Hub). Static HTML/CSS/vanilla-JS, no build step, deploys
  via GitHub Pages. `index.html` shell, `app.js` (renders tabs: Collection /
  Value / Sales Map / Buy Radar / Targets / Drafts / About, card-detail modal,
  theme toggle, SW registration),
  `styles.css` (card-hobby theme: felt-green/charcoal + foil-gold, dark default
  + light via tokens), `manifest.webmanifest` + `sw.js` (installable, offline),
  `icon.svg`, `.nojekyll`, `img/` (card photos). Reads `docs/data.json`.
- Card rows + the detail modal show a **photo thumbnail** (big image in the
  modal), falling back to a **smart placeholder** when there's no photo — a
  team-colored gradient (`TEAM_COLORS` map in app.js, keyed by `c.team`) with the
  player's initials, so the collection looks designed even with zero photos.
  Photos are auto-detected: drop `docs/img/<SKU>.{jpg,jpeg,png,webp}` (e.g.
  `CARD-0019.jpg`) and `build_web._image_for` wires it in — no spreadsheet edit.
  NOTE: this env's network is locked to eBay's API only — PSA/other web hosts are
  proxy-blocked, so we CANNOT auto-fetch card/cert images here. For graded cards
  the owner opens psacard.com/cert/<n>, saves the slab image, and sends it; also
  note reusing PSA's images on listings is a copyright gray area — real photos are
  safest for anything actually listed. Each priced item
  also shows a **price-basis pill**: gold **ASKING** (active-listing comps, the
  default today) or green **SOLD** (real sold comps). Basis comes from the
  `price_basis` CSV column (`asking`/`sold`), surfaced by `build_web._price_basis`;
  flip rows to `sold` when Marketplace Insights is granted and re-priced.
- **PC / widescreen layout (v10)**: at ≥1000px the same DOM reshapes into a
  "Command Center" — bottom tab bar becomes a left sidebar rail (`.navbrand`
  brand + `.navfoot` live collection-value card, hidden on phones), the appbar
  slims down (brand hidden), `.list` rows become a display-case **card grid**
  (`.crow` flex-column tiles, big photo top, foil-shine sweep + gold-glow hover
  via `.crow::after`), the Value tab lays out as a dashboard (hero banner, 6-up
  stat row, side-by-side `.vgrid` panels), and the detail sheet becomes a
  centered two-pane dialog (`.mgrid`: photo | specs). All in one
  `@media (min-width:1000px)` block in styles.css — the phone layout above it
  is untouched. Keep `.crow { align-items: stretch }` in that block (base rule
  centers, which double-clips overflowing tile text).
- **Search + sort (v10)**: Collection toolbar with instant search (`state.q`,
  every word must match player/team/set/brand/year/SKU/etc — `matchQuery`) and
  a sort select (`state.sort`: tier default, value ↑↓, A–Z, newest). Typing
  re-renders only the results container so the input keeps focus; pressing `/`
  focuses search (PC), Esc closes sheets. Search + non-tier sorts show a flat
  grid with a result count; the tier sections return when cleared.
- **Value-over-time (v10)**: `build_web.py` carries a `history` array forward
  in `docs/data.json` (one `{d,v,n}` snapshot per day, updated in place on
  same-day rebuilds, capped ~2yr). Since data.json is committed, the Pages
  Action carries it too. The Value tab renders it as a dependency-free SVG
  line chart (`trendChart`); with <2 points it shows a "tracking started" note.
- **🗺️ Sales Map tab (v21).** Owner wanted "a tab that's a sales map — which
  cards I own are in a good position to sell, with analytics of price change
  over time." Pure client-side over data already in `data.json` (no new keys):
  `app.js viewSalesMap` scores every held, priced card with a **Sell Score
  (0–100)** = value(34, log) + liquidity/desirability(36: graded/auto/numbered/
  rookie/football) + price-confidence(10: sold/est_sold/asking basis) +
  momentum(20, centred on week-over-week `prev_price`). `sellScore`/
  `sellMomentum`/`SELL_RATING` → 0–3 rating bars (Prime / Good to sell / Fair /
  Hold). The tab has: headline tiles (how many are Prime to sell), a **Sell map**
  SVG scatter (`quadrantMap`: x = value log, y = readiness, top-right =
  prime-to-sell, dots colour by rating, tap → card modal), a **Best positioned
  to sell** ranked list (`sellRowEl`, reason chips + a price sparkline), and a
  **Price changes** section (reuses `trendChart` + a `moversSplitPanel` of
  weekly gainers vs decliners). Works today off value+liquidity; momentum,
  sparklines, and gainers/decliners fill in automatically as weekly re-price
  runs accumulate `price_history.csv`. `build_web._price_series` now bakes each
  SKU's price-over-time series (`price_series`: [{d,p}], last-per-day, capped 60)
  into each card, feeding the Sales Map sparklines AND a new **Price history**
  box in the card modal (`priceHistoryBox`, shows first→latest change; hidden
  until 2+ snapshots). Sparklines (`sparkline`) are dependency-free SVG. The
  tab wraps its content in `.smgrid` (map=`.smmap`, list=`.smlist`,
  analytics=`.smtrends`) — a plain stack on phones, a 2-column dashboard on PC
  (v22): DOM order stays map→list→analytics so phones are untouched, while the
  `@media (min-width:1000px)` `.salesmap` rules use grid-row/column placement to
  put map+analytics in the left column and the ranked list spanning the right.
- `build_web.py` — regenerates `docs/data.json` from the catalog (incl. per-card
  `image` + `price_basis` + `price_series` + `market` {median,count}, plus the
  `history` snapshots above) AND a self-contained
  `output/preview.html` (CSS+JS+data
  inlined) for previewing. Run it after any catalog change so the app reflects it.
  NOTE: the Artifact CSP blocks images, so photos only show on the live Pages
  site, not in the Artifact preview (placeholders show there).
- PWA release ritual (on any `docs/` frontend edit, à la Sports-Hub): bump the
  `?v=N` on vault.css, selling.js, charts.js + app.js in `index.html` (v64+
  file set), the manifest icons, and `CACHE`/SHELL `?v=N` in `sw.js`, run
  `node --check docs/app.js`, rebuild, then ship to main. Skipping
  this makes the service worker serve stale CSS/JS. Current: v69. The live
  version also shows as a tag in the top bar (`.ver` / `#verpill`, driven by
  `APP_VERSION` in app.js) so the owner can verify the loaded build at a glance
  — keep `APP_VERSION` in lockstep with the `?v=N` bump on every frontend ship.
  Current: v69. **`sw.js` is network-first for HTML navigations + data.json
  (v23):** the shell used to be pure cache-first, so after a ship the app kept
  loading the OLD `index.html` (→ old `?v=N` CSS/JS) until the SW fully cycled —
  a fix could be live yet still look broken on the owner's screen. Now
  `networkFirst()` serves `index.html`/`data.json` from the network when online
  (cached fallback offline), so a new build's asset versions load on the very
  next open. Versioned assets (`styles.css?v=N`, `app.js?v=N`, icons) stay
  cache-first (immutable per version). If the owner ever still sees a stale
  build, one full close-and-reopen of the app clears it.
- App v11 additions: **Targets tab** (🎯 watchlist with fair/buy-under chips),
  **Business row** on Value (revenue/realized profit/listed/sold — only shows
  once something is listed or sold), **Movers · this week** panel + ▲▼ chips
  (need price_history), Value-by-sport and Value-by-grade $ panels
  (`summary.sport_stats`/`grade_stats`), LISTED/SOLD badges + Status filter
  facets, sold items excluded from estimated value (Priced tile denominator is
  total−sold), **share deep-links** (`#sku=CARD-000N` opens that card's modal;
  Share button copies/shares the URL) and a PSA cert lookup link in the modal
  (cert parsed from notes by `build_web._cert_for`).
- App v12: **comps in the card view.** `comps.py` search functions also return
  `sample_items` [{t,p,u}] with listing URLs; `reprice.py` saves the top 5 per
  card to `data/comps_snapshot.json` (committed; it now queries EVERYTHING
  unsold — merch + SKIP_SKUS included — but still only auto-applies where
  safe; those are "held"). `build_web._comps_snapshot` attaches them as card
  `comps` → the modal shows an "On eBay now (asking)" / "Recent eBay sales"
  box (auto-relabels when source=sold) with an as-of date. Modal also has
  always-available **Live listings / Sold on eBay** buttons (public eBay
  search URLs built from the card title — no API needed). The snapshot file
  doesn't exist until the first keyed reprice run; the box just hides.
- App v32: **card popup leads with money, specs fold to the bottom.** Owner
  (2026-07-31, with a screenshot): opening a card showed a 13-row spec sheet
  they already know, with value/profit buried below it — "at the top should be
  what I could sell it for right now, how much I bought it for, the profit
  margins, the price history." New order in `openModal`: title → **`moneyHero`**
  → `marketBox` → `priceHistoryBox` → `myNumbersBox` → `compsBox` → list bar →
  buttons → **`<details class="cardspecs">` (closed)** holding the kv specs +
  eBay title. `moneyHero` = big "Could sell for now" value (green "Sold for"
  on sold items) + basis/real-sold subline + inline sparkline, then a 3-up
  You paid / Est. profit / Margin row, where a missing cost renders a dashed
  **＋ add** button that scrolls to and focuses the My-numbers cost input
  (`#mhAddCost`). Replaced `costProfitBox` in the modal (still defined but
  unused there — the hero carries its numbers + the gross-before-fees note);
  dropped the now-duplicated "Card Vault value"/"Price basis" kv rows.
- **THE COMP-QUERY LADDER (2026-09-09) — the root cause of "tough to trust ur
  numbers."** Owner said the collection looked overpriced and they couldn't
  trust the valuations. Auditing it found the real fault was not the haircut but
  **the search query**: `comps.query_for` = the full eBay title, which carries
  the CARD NUMBER (`#TC-BRO`, `#TH-13`). Sellers almost never type those, so the
  exact search returned 0 and we fell straight to `broad_query_for` — which
  **drops the insert/parallel name**, the single most searchable thing about an
  insert card. Net effect: a PSA 10 Bijan Robinson *Turn of the Century* auto was
  priced against every other Bijan card, and an Anthony Richardson *Thrillers*
  /75 (real asking ~$100) was priced against $1–3 base Thrillers.
  **Fix — `comps.focused_query_for` + a 4-tier ladder in `get_comps`:**
  `exact` (full title) → `focused` (everything identifying MINUS the card
  number) → `focused_raw` (also minus the grade, so RAW comps for a slab) →
  `broad` (player only). It stops at the first tier with ≥`MIN_GOOD_COMPS` (3)
  relevant comps, else keeps the most specific non-empty tier. `CompResult`
  gained **`match_level`**, and `reprice.py` now auto-applies **only `exact` and
  `focused`** (it used to test the string `"(broad match)" in r.query`).
  Result across 34 held items: **13 exact + 7 focused + 4 focused_raw, broad down
  to 9** (was ~everything niche). Re-priced the whole catalog off it: 6 auto
  updates, 3 flagged-but-hand-applied where the pool was deep (CARD-0003
  Skattebo $5.27→$3.07 / 28 comps, CARD-0009 Bech $4.38→$11.85 / 36, CARD-0012
  Wiseman $48.39→$22.66 / 24). Held CARD-0021 Pollard and CARD-0026
  LeBron-Wembanyama — both still only 4 comps, and a +153% / +68% move on 4
  listings is a guess, not a market. A second run applied 0, confirming it
  converged. ⚠️ The audit also disproved the "everything is overpriced" read:
  among cards we can actually identify, MORE are under their asking median than
  over. The overvaluation risk is the asking-vs-sold gap (below), not the prices
  being made up.
- **v51 — the app was reporting OUR OWN corrections as market performance.**
  Owner asked the sharpest question of the session: *"are the performance loss
  or gains numbers based on ur prior incorrect numbers"*. **Yes, they were.**
  `prev_price` comes from `price_history.csv` rows aged 1–8 days, so the day
  after re-anchoring 16 prices the app cheerfully showed CJ Stroud **▼38%**,
  Wiseman **▼81%**, Pollard **▼71%** — none of which is the market. It was us
  fixing our own numbers, presented as the cards crashing. It poisoned four
  places at once: the row/hero change chips, **Movers · this week**, the Sales
  Map **momentum** score (20 pts of Sell Score), and the value chart.
  - **`price_history.csv` gained a `kind` column** — `market` (what
    `reprice.py` writes) vs **`correction`**: a day we re-based a price on
    better data rather than observing the market. Old rows backfilled as
    `market`.
  - **`_price_changes`: a correction REPLACES the baseline** with the price it
    re-based to, rather than merely capping it. ⚠️ That distinction matters —
    ages are day-granular, so two rows from the same day can't be ordered, and
    a mere cap left MERCH-0001's pre-markdown $399 still eligible. A correction
    made *today* (age 0) leaves no baseline at all → **no chip**, which is the
    honest answer, and the chip returns next Monday measured against the
    corrected price.
  - **Marked as corrections:** today's 16 (PSA + Terapeak re-pricing), plus two
    from 2026-09-09 that were the same class and had been lying since:
    **MERCH-0001/0002** (the 45% merch haircut — a change of METHOD, showing as
    "▼45% this week") and **CARD-0029** (value moved to the owner's own
    recorded comps, showing ▼6.8%). Comp-driven hand-applied updates
    (CARD-0003/0017 etc.) stay `market` — the number came from comps, so the
    move is real.
  - **The rule going forward:** a change chip answers *"did the market move?"*.
    If a price changed because we changed **where the number comes from**, it's
    a `correction`; if comps moved, it's `market`. Any future re-anchor must
    append correction rows or the app will lie again.
  - The **value chart** flags a correction day (`history` entry gains `c:1` via
    `_corrected_today()`) and prints a `.trendnote` under it: "↺ The drop of
    $293 on 09/10 is a re-pricing onto better data, not a market move."
  - The card modal's **Price history** box had the same lie in a second place
    ($189 → $55 as "▼71% · from weekly eBay re-price"). `_price_series` points
    now carry `c:1`, and a series spanning a correction shows a muted
    **"re-priced"** instead of a change chip, with the footer naming the date.
  Verified: 0 of the 16 corrected cards show a chip; CARD-0017 (a genuine
  comp-driven −27.2%) keeps its chip and its "from weekly eBay re-price"
  footer; Movers drops from 6 rows to the 3 real ones.
- **v50 — revenue is split by YEAR, because the two sales aren't from the same
  one.** Owner confirmed the Jalen Hurts card sold **Sept 2025**, a year before
  the Jefferson jersey (Sept 2026) — which also explains why it was missing
  from the catalog: they'd already sold it. So the date stands as entered;
  nothing to correct. But a single "Revenue $655" tile silently merged two tax
  years, which is wrong for a business.
  - The Business eyebrow now reads **"Business · all time"**, and whenever more
    than one year is represented a compact `.yearrows` panel breaks it out —
    `2026 · 1 sold · $255 · +$205` / `2025 · 1 sold · $400 · +$350`. One year
    only → no panel, so nothing changes until it's needed.
  - Computed client-side off `c.sold_date`, not the baked summary, so a sale
    marked on the device (v48) appears in its year immediately.
  - ⚠️ **Fixed alongside: `total_cost` counted SOLD cards.** It sits right next
    to Est. profit, which is computed over unsold cards only, so the two tiles
    disagreed — Total cost $220 (incl. the Jefferson and Hurts costs) beside a
    profit figure built on $120 of held cost. A sold card's cost belongs to
    realized profit, not to what you hold. Now `_money(unsold, "cost")` in
    `build_web` **and** the matching `!c.sold` guard in `recalcMyData` — change
    both together or the app and the build drift apart.
  Verified at 390px both themes and 1280px: Total cost **$120.00** beside Est.
  profit **$264.49** (same two cards), both year rows correct, no overflow.
- **v49 — REAL SOLD DATA, at last: the owner started sending Terapeak screens.**
  Four screen recordings, no words, each one eBay's **sold** research page opened
  from the app's 📊 Terapeak button (the v30 deep-link). This is the workaround
  the whole architecture has been waiting on since eBay denied Marketplace
  Insights — actual sale prices with dates, transcribed into
  `data/manual_sales.csv` exactly as the file's docstring intends. **21 rows
  added**, and `_owner_sold_value` then repriced four cards with no code change.
  - **PSA vs real eBay sold — the cross-check, and it cuts both ways:**

    | Card | PSA app | eBay sold (Terapeak) | Verdict |
    |---|---|---|---|
    | CARD-0022 Bijan TOTC auto | $163 | **2yr avg $163.05** | dead on |
    | CARD-0026 LeBron/Wemby #371 | $160 | **90d avg $165.85** | close |
    | CARD-0021 Tony Pollard PSA 10 | $168 | **$55** (only exact sale in 2 yrs) | **PSA badly off** |

    So **PSA is trustworthy where a card trades often and unreliable where it
    doesn't** — exactly the n=1 risk flagged in v47 when the detail screen turned
    out to say "Last Sold". The tell was on screen the whole time: Pollard's
    Collection row showed **+205.5%**, i.e. one spiky sale, not a market. ⚠️
    **Treat a big ± % chip on a PSA row as a warning, not a valuation** — go get
    the Terapeak read before trusting it.
  - **Repriced off real sales** (all four now basis `sold`, keeping the old
    number as `est_price` so the modal shows "PSA's estimate was $168"):
    CARD-0021 Pollard **$168 → $55** (1 comp), CARD-0022 Bijan **$163 →
    $152.49** (5), CARD-0026 LeBron/Wemby **$160 → $177.50** (8, and the only
    card to go UP), CARD-0018 Anthony Richardson Thrillers /75 **$74.99 →
    $19.95** (7) — that last one was hand-set above *every* Thrillers sale in
    two years ($3–$45, avg $21.85) and is raw, not graded.
    Held collection value $2,611.03 → **$2,449.98**.
  - **`basis_note` moved ABOVE the green "priced off real sold prices" line** in
    `trustNote`. It is an explicit per-card override and has to outrank every
    generic note, or a thin read hides behind a confident green tick. Pollard
    (n=1, 20 months old) and Richardson (no exact-parallel match) both carry one.
  - ⚠️ **`output/preview.html` was missing `<meta charset>` AND
    `<meta name="viewport">`** — both now emitted by `build_web` ahead of the
    `<title>`. Two real traps: without charset the browser sniffs windows-1252
    and every emoji, ✓/⚠ and curly quote renders as mojibake; without viewport
    it lays out at ~980px, so **a width check run against the preview is
    meaningless** — it reported a 7px overflow that `docs/index.html` (verified
    clean at 390/360/1280) does not have. Measure layout against `docs/`, not
    the preview, and keep both tags.
- **v48 — "marked sold but still sittin in collection" was a REAL bug, not a
  stale cache.** Owner's report, and the instinct to blame the service worker
  was wrong: the live site was correct (Pages run 68 green, `data.json` on main
  had CARD-0033 `sold: true`), yet the complaint was still valid, because the
  gap is on the DEVICE between tapping **Mark sold** and the rebuild landing.
  - **Root cause.** `recalcMyData` applies device-entered **costs** onto
    `c.cost` and device-entered **comps** onto `c.my_sales_all` — but for
    `myData.sold[sku]` it did exactly one thing: *prune* it once the sheet
    caught up. It never applied it. So `c.sold` stayed false, and every
    `!c.sold` filter in the app (Collection list, tier sections, search,
    app-bar count, Value tiles) kept showing a card the owner had just sold,
    for the ~2 minutes until the rebuild — longer on a stale shell. Same
    half-done shape as the bug v39 fixed for the baked path: v38 added the
    device `sold` map and wired it to the sync but never to the view.
  - **Fix.** `recalcMyData` now snapshots the baked values once
    (`_csvSold`/`_csvSoldPrice`/`_csvSoldDate`/`_csvListed`) and, for a device
    entry on a card the sheet doesn't yet have sold, sets `c.sold`,
    `sold_price`, `sold_date`, clears `listed`, and flags **`sold_local`**.
    Everything downstream then does the right thing with no other change.
  - ⚠️ **The prune MUST test `c._csvSold`, not `c.sold`.** After this change
    `c.sold` can be true *because of* the very device entry that still needs
    syncing — pruning on the live flag would delete the owner's sale before it
    ever reached GitHub. Verified explicitly: the pending entry survives.
  - **Money moves with the card.** A card leaving the Collection without
    appearing in revenue would just be a different lie, so `recalcMyData` also
    recomputes `total_value` / `revenue` / `realized_profit` / `sold` /
    `listed` from a one-time `data._baseSummary` snapshot — idempotent, so
    repeat calls and undo land exactly back on the baked numbers.
  - The popup's sold section now branches on `c.sold && !c.sold_local`, so a
    device-marked sale keeps its **undo** link and says "Already out of your
    collection on this phone. Save below so every device sees it (~2 min)"
    instead of falsely claiming it's already counted in revenue.
  Verified at 390px against the real data: (A) baked only → 34 cards, $2,611,
  Revenue $655 / Sold 2. (B) device sale $150 on CARD-0019 (value $101) → 33
  cards, **$2,510** (−$101 exactly), Revenue **$805**, Realized **$705**, Sold
  **3**, and the local entry still pending. (C) a device entry for a card the
  sheet already has sold → pruned, numbers unchanged, no double-count.
- **v47 — `basis_note`, and the one card that went UP.** Owner sent the PSA
  detail screen for CARD-0032 Brock Purdy: *"Only thing they have is PSA 8
  sale."* Three things came out of it.
  - **Catalog bug: the card is serialled `/15` and `serial_run` was blank.**
    So it was titling and scoring as un-numbered — it missed the Numbered
    filter and the `sellScore` numbered-liquidity points. Fixed; the eBay title
    now reads `... PSA 9 AUTO /15 RC Mirror Teal Etch`. Worth spot-checking
    `serial_run` on other parallels when a PSA screen shows one.
  - **$199 → $617.97, the only price today that rose.** PSA's sole recorded
    sale of this card is a **PSA 8 at $617.97 (Sep 19 2024)** and ours is a
    **PSA 9**. Live eBay backs up that our hand-set $199 was far too low: the
    *less rare* /50 Mirror Teal PSA 9 auto asks $574–$1,499, the Mirror Red
    Etch /25 PSA 9 asks $1,000, and a raw Teal Etch 1/15 asks $2,800. Priced to
    the one real SOLD number as a **conservative floor** rather than to any of
    those asks — pricing off asking medians is the exact mistake v46 undid.
    Revisit when a PSA 9 of this card actually sells.
  - **New optional column `basis_note`** (catalog.py `COLUMNS`, carried through
    `build_web` to the card payload). One plain sentence naming what a price is
    really built on, for the cases `price_basis` alone can't describe honestly.
    `trustNote` renders it **first, in gold**, ahead of every generic line —
    here: "⚠ PSA has only one recorded sale of this card and it is a PSA 8
    ($617.97, Sep 19 2024) — ours is a PSA 9, so this is a floor, not a
    ceiling." Blank on every other row, so nothing else changed. Use it instead
    of hardcoding a caveat in the UI (same lesson as v35's haircut).
  - ⚠️ **Wording softened: "market estimate" → "price … from their recorded
    sales."** This detail screen labels PSA's number **Last Sold**, which
    suggests the Collection-list figures are recorded sale prices rather than a
    modelled estimate (the ± % chips then read as change vs the prior sale).
    Not confirmed — but the softer phrasing is true either way. **If it IS
    last-sold, those are n=1 reads**, which matters for thin cards; worth
    checking a couple of detail screens against the list before leaning harder
    on them.
  Collection value $2,530.06 → **$2,949.03**.
- **v46 — PSA's own estimates are now a first-class price basis (`psa`).** The
  owner sent a screen recording of the PSA app's Collection tab: 16 graded items
  with PSA's market estimate on each, saying "this is their current market
  value." Two things came out of it.
  - **We were 51% over PSA across the board.** The 14 graded cards we could
    match totalled **$1,734.82** on our numbers vs **$1,150** on PSA's. Worst
    offenders: CARD-0027 Deshaun Watson $44 → **$12** (-73%), CARD-0012 Wiseman
    $22.66 → **$9** (-60%), CARD-0022 Bijan TOTC auto $349 → **$163** (-53%),
    CARD-0024 LaPorta $105.59 → **$53** (-50%), CARD-0028 Mbappe $132 → **$67**
    (-49%). Root cause is structural, not a bug: **every one of those rows had
    "PSA app value" in its notes** — they were originally PSA-anchored, and
    `reprice.py` then walked them upward off ACTIVE/asking comps week after
    week. Asking medians run above sold; PSA reads real sales. Same lesson as
    the MERCH-0003 jersey ($699 valued → $255 sold), now with 14 more datapoints.
  - **`price_basis = "psa"`** is the fix that makes it stick. `catalog.py`
    documents it, `build_web._price_basis` accepts it, and **`reprice.py` will
    never auto-apply over a `psa` row** (`psa_anchored` check next to
    `SKIP_SKUS` — self-maintaining, so no SKU list to remember). App side: a
    violet **PSA** basis pill (`.b-psaval` — deliberately NOT PSA's brand red,
    which would sit next to the red SOLD status badge, the exact confusion v43
    removed; note `.b-psa` was already taken by the gold grade badge), a green
    trust note "✓ PSA's own market estimate for this card in a PSA 10 holder —
    from their sold data, not our eBay guess", `sellScore` price confidence 9
    (between `sold` 10 and `est_sold` 6), and basis-aware wording in
    `moneyHero` + `marketBox`.
  - ⚠️ **`marketSolid` now returns false for `psa` AND `sold` bases.** The
    "Room up to typical +84%" row was firing on PSA-priced cards — telling the
    owner there was upside to the eBay ASKING median, which is precisely the
    inflation we just corrected for. On those cards the modal now says
    **"Sellers ask above this +84%"** instead: the same two numbers, read the
    right way round. Never re-enable headroom against an asking median on a
    price that came from sold data.
  - Precedence, unchanged and deliberate: `sold_price` > owner-recorded sold
    comps (`_owner_sold_value`) > PSA > est_sold > asking. CARD-0029 Cade
    Cunningham keeps the owner's own 4 recorded comps ($232) and shows
    **"PSA's estimate was $215"** underneath — the new `est_basis` field on the
    card payload is what lets that row name its source instead of always saying
    "Our comp estimate was".
  - **CARD-0033 Jalen Hurts** (2020 Donruss The Rookies Autograph TR-JAH, PSA
    10, **$338** — the collection's most valuable card) was in the PSA app and
    **missing from the catalog entirely**, same as MERCH-0003 was. Added.
  - ⏳ **Open:** CARD-0032 Brock Purdy (2022 Certified Rookie Signatures Mirror
    Teal Etch, PSA 9) is the 16th item but the recording scrolled past before
    its price rendered — still at its hand-set **$199** on `asking` basis.
    Ask the owner for that one number and flip it to `psa`.
  Collection value $2,742.88 → **$2,530.06** (graded down $550.82, Hurts up
  $338). Verified at 390px both themes + 1280px desktop: 14 PSA pills, no
  horizontal overflow, both modal paths correct.
- **v45 — the tab bar is IN the page flow now (the real fix for v44).** v44
  treated the owner's "bottom menu rises up" as a perception problem, because
  headless Chromium measured the bar identically on both tabs. Their next two
  screenshots disproved that: on **Merch** the bar rendered ~170px higher AND
  stopped short of the screen bottom (page-coloured strip beneath it), while on
  **Cards** it sat flush. A real iOS mis-render of `position: fixed` +
  `backdrop-filter` on a page that isn't scrollable — not reproducible in
  desktop Chromium, so measuring there proved nothing.
  Fix removes the possibility instead of chasing it: `body` is a
  **flex column** with `min-height: 100dvh` (with a `100vh` fallback line
  first), `main { flex: 1 0 auto }`, and `.nav` is **`position: sticky;
  bottom: 0`**. The bar lands at the bottom *by construction* on a short tab and
  sticks there while a long tab scrolls — no fixed-position quirk left to hit.
  `backdrop-filter` is gone from the bar (opaque `var(--surface)`; content
  scrolls behind it), which removes the other half of the iOS combination.
  `body`'s `--navh` padding is no longer needed (the bar occupies real flow
  space) and is 0. The **desktop rail keeps `position: fixed`** — re-declared
  inside the `@media (min-width:1000px)` block, since the base rule no longer
  sets it. `measureNav()` and the update bar now test for `sticky` (phone bar)
  rather than `fixed` (desktop rail) — ⚠️ if the bar's positioning ever changes
  again, update BOTH of those checks or the update banner will sit on top of it.
  Verified 390x844 both themes: nav box byte-identical on Cards and Merch
  (top 737 / bottom 844 / h 107), flush to the viewport bottom on both, last
  row clears it when scrolled to the very end, and the 1280px desktop rail is
  still a full-height fixed sidebar.
- **v44 — the bottom tab bar stops looking like it floats up.** Owner: *"when
  I click merch the bottom menu buttons rise up."* Measured first: the bar is
  `position: fixed; bottom: 0` and its rect is **identical** on Cards and Merch
  (top 737 / bottom 844 at 390x844) — it never moves. Two real faults produced
  the impression, both fixed:
  - **The bar was invisible.** Its background was
    `color-mix(in srgb, var(--bg) 90%, transparent)` — 90% of the PAGE colour.
    On a long tab, content scrolling behind it reads as a bar; on **Merch (2
    items) there is nothing behind it**, so the buttons appeared to hover in
    empty space. Now `color-mix(in srgb, var(--surface) 96%, transparent)` +
    `box-shadow: 0 -6px 18px rgba(0,0,0,.10)`, so it reads as a bar pinned to
    the bottom edge on ANY tab. (Verified in both themes.)
  - **The reserved space was a guess.** `body { padding-bottom: 76px + safe }`
    while the real bar is **107px** (7 tabs in a 4-wide grid = two rows, plus
    the home-indicator inset), so the last ~30px of any scrollable tab sat
    UNDER the bar. `measureNav()` now publishes the real height as **`--navh`**
    on `:root` (re-measured on resize + orientationchange) and body reserves
    `calc(var(--navh, 110px) + 10px)`. WARNING: `offsetHeight` already includes
    the safe-area padding — do NOT add `env(safe-area-inset-bottom)` on top of
    `--navh` (the v40 update bar did, floating a home-indicator too high; fixed
    here too).
  Verified 390x844 both themes: `--navh` 107px, body padding 117px, bar flush
  to the viewport bottom on Cards AND Merch, and scrolled to the end of the
  Cards tab the last row's bottom (703) clears the bar's top (737).
- **v43 — nothing says "you sold this" about a comp any more.** Owner added 4
  comps to CARD-0029 and asked *"it says real sold yours in there — does it
  think I sold it for that price?"* It didn't (the card was never marked sold,
  never left the collection), but three bits of wording made it look like it
  might have, all left over from before the v38 comp/own-sale split:
  - **The green `SOLD` price-basis pill** was the worst offender — it sat
    inches from the RED `SOLD` status badge (`.b-soldtag`) and appeared on
    cards the owner still owns. Renamed to **`REAL`** ("priced from real sold
    prices you recorded"); all three pills gained `title` tooltips. The word
    "sold" now belongs to the status badge alone. Keep it that way.
  - "Real sold — **yours**" → "Real sold — **comps you added**"; the money
    hero's "N you tracked" → "N comps you added"; the Sales Map row's
    "(yours)" → "(your comps)"; the no-comps footer now says "what other
    copies actually sold for, not what you got."
  - New **⏳ pending state** in `trustNote`: comps still only on this phone
    (`my_sales_all` entries flagged `local`) now say "N comps added on this
    phone — save below and they set this card's value in ~2 min", so the gap
    between typing and the price moving is explained rather than mysterious.
  Confirmed live on the owner's own data: they had already saved 4 comps
  ($239/$225/$250/$210) → CARD-0029 **$249 → $232** (median), basis `sold`,
  `est_price` $249 preserved, `sold: False`, still in the Collection, and the
  collection total $2,759.88 → **$2,742.88**. The pipeline works; only the
  labels lied.
- **v42 — iOS zoom bug fixed (two causes, not one).** Owner: *"when I'm
  clicking stuff it keeps zooming in like I'm double tapping."* Both causes
  were real and needed different fixes:
  1. **Double-tap-to-zoom** fires on any tappable that hasn't opted out.
     `touch-action: manipulation` was set on `button` ONLY — so tapping a card
     row (`.crow`), a comp link (`.comp`), a Buy Radar deal (`role=button`) or a
     label zoomed the page. Now set on `html, body` (touch-action applies down
     the ancestor chain) plus the interactive selectors. `manipulation` kills
     the double-tap only — **pinch-zoom still works**, so nothing is taken away
     from accessibility. Never "fix" this with `maximum-scale=1` /
     `user-scalable=no`: it disables pinch-zoom and modern iOS ignores it anyway.
  2. **Focus zoom** — Safari zooms the whole page when a text field smaller
     than **16px** takes focus, and every input here was 14px, so typing a cost
     or using search zoomed in. All `input`/`textarea` are now 16px (`.search
     input`, `.compsbox.mydata input`, `.mdtoken input`); `.search input`
     padding trimmed 10px → 9px to keep the toolbar the same height. `<select>`
     is left alone — iOS opens a picker for those, it doesn't zoom.
  Verified at 390px in BOTH themes with a touch-enabled mobile context: every
  input computes 16px, `touch-action: manipulation` resolves on body/rows/
  search/select, all six popup inputs still fit inside 390px, no horizontal
  overflow anywhere.
- **v41 — the update check also runs on RESUME, not just cold start.** Owner:
  *"Browser on v40 and app on v38."* Two lessons: (a) the installed iOS PWA has
  its own storage, separate from Safari's, so Safari being current says nothing
  about the home-screen app; (b) **the v40 banner could not rescue a phone on
  v38 — the version check ships INSIDE the app, so a shell older than v40 has no
  code to run it.** Chicken-and-egg: the first upgrade past a stale shell is
  always manual. The escape hatch that reliably works on iOS is **delete the
  home-screen icon and re-add it from Safari** (Share → Add to Home Screen);
  a swipe-away relaunch works only if iOS actually performs a navigation.
  `sw.js` was already doing everything right (skipWaiting + clients.claim +
  network-first HTML/data), so this was not a service-worker bug.
  v41 adds a `visibilitychange` re-check (`checkVersion`, guarded so it can't
  stack banners): a phone app is resumed far more often than cold-started, so a
  ship landing while it sits backgrounded now surfaces the moment the owner
  comes back to it. Verified: no banner when versions agree, none while hidden,
  banner on return to foreground, exactly one bar after repeated resumes.
- **v40 — the app tells the owner when it's out of date (and fixes itself).**
  Owner shipped-but-stale AGAIN ("Still on v38. It's live?" — it was; their
  screenshot predated the deploy by 4 minutes, and the phone then held the old
  shell). The network-first SW from v23 helps but doesn't cover an installed
  iOS PWA that was never fully closed. Fix: `build_web._app_version()` parses
  `APP_VERSION` straight out of `docs/app.js` and bakes it into `data.json` as
  **`app_version`**. Because data.json is fetched network-first, even a stale
  shell gets the fresh file — so `boot()` compares `data.app_version` to its own
  `APP_VERSION` and, on a mismatch, drops in an **`.updbar`** "🔄 Update ready
  (vNN) — tap to load it / You're on vNN". Tapping it deletes every Cache
  Storage entry, unregisters the service worker(s), and `location.replace`s with
  a cache-busting `?u=<ts>` — the sequence that actually works on an installed
  iOS PWA, where a plain reload often doesn't. The bar measures `.nav`'s real
  height and sits above it (the tab bar wraps to two rows on narrow phones and
  becomes a side rail ≥1000px), so it never covers the tabs.
  ⚠️ This only works if `APP_VERSION` is bumped in lockstep with the `?v=N`
  assets — the release ritual above — since data.json now derives from it.
- **v39 — a sold item actually LEAVES the collection.** v38 made the sale
  count (revenue, realized profit, SOLD badge) but the item still sat in the
  Collection tab, so the owner reasonably asked "why's the Jefferson jersey
  still in my collection then?" It was half-done. Now:
  - `viewCollection` filters `!c.sold`, so the Cards/Merch counts, tier
    sections, search and every list exclude sold items (Merch 3 → 2).
  - The app-bar count is the HELD count (`35 cards` → **34 cards**), and the
    Value tab's Cards tile is `total_cards - sold`.
  - `build_web`'s descriptive tiles (merch/physical/rookies/autos/graded) count
    `unsold`, not `cards` — otherwise "Autographs 10" couldn't be reconciled
    with the 9 you can actually find (`total_cards` stays all-time; the Priced
    denominator already subtracted sold).
  - The Status filter's dead **Sold** facet is gone (nothing sold is in the
    list to filter for).
  - Sold items get a home under the Value tab's Business row: a **"Sold · out
    of the collection"** list, newest first, so the sales history is visible
    where the money is. Deep links (`#sku=…`) to a sold card still open it.
  RULE going forward: the Collection tab is what you OWN. Anything sold belongs
  to revenue and shows only under Business. Keep new views on the same side of
  that line — check `!c.sold` when adding any collection-wide list or count.
- **v38 — "I sold it" vs "someone else sold one" are now different things.**
  The owner: *"Make sure it's clear when I'm adding a price that I sold it for
  vs prices I'm seeing others sold for. Once something is sold it should be
  removed from my collection and into the revenue tracking."* Dead right — the
  single "It sold for ($)" box did double duty, which is exactly how the
  Jefferson jersey got recorded as a comp and then had to be moved to sold by
  hand. Now:
  - **`data/my_numbers.json` gained a `sold` map**: `{"sold": {sku: {d, p}}}`
    alongside `sales` (comps). `sales` = what OTHERS got → prices the card, the
    owner keeps it. `sold` = the owner's OWN sale → retires it.
  - **`build_web`** `_my_numbers` returns `(costs, sales, sold)`; an entry in
    `sold` sets `sold_price`/`sold_date` and clears `listed` on the Card BEFORE
    the held/sold split, so the item leaves collection value and lands in
    revenue + realized profit. The sheet wins if it already records a sale.
  - **App**: the My-numbers box is two labelled sections — 📈 *"Prices you saw
    other people get / Sets what this card is worth. You still own it."*
    (button **Add comp**) and 💰 *"Did you sell this card? / Moves it out of
    your collection and into revenue."* (button **Mark sold**, gold `.warn`,
    behind a `confirm()` since it changes what the collection IS). After
    marking: a green "✅ Marked sold for $X … undo" state; on a card the sheet
    already has as sold, a green "✅ You sold this on DATE for $X" and NO
    re-sell form. `recalcMyData` prunes the device entry once the sheet has it.
  - **The Claude fallback message** now spells the two apart: `SKU — I SOLD IT
    for $X on DATE` (→ inventory.csv sold_price/sold_date, clear listed) vs
    `SKU — comp: someone else sold one for $X on DATE` (→ manual_sales.csv).
    Parse it that way; the old ambiguous `SKU — sold for $X` format is gone.
  Verified end to end: marking CARD-0029 sold at $210 moved collection
  $2,759.88 → $2,510.88 with revenue $255 → $465, realized $205 → $415, sold
  count 1 → 2; the one-tap save wrote `{"sold":{"CARD-0029":{...}}}`; undo and
  revert restored every number.
- **v37 — a sold price the owner records now BECOMES the card's value.** Owner
  asked "can I add sold prices I see … to better update the pricing?" — they
  could already type them (v29/v31), but the entries were only DISPLAYED
  (`mySold` line, sell-score confidence); they never touched `asking_price`, so
  the collection value stayed on asking-comp estimates. Now `build_web`
  overlays them BEFORE any money math: `_owner_sold_value` takes the median of
  the last 5 tracked sales per SKU (median so one outlier can't swing it) and,
  for any unsold card that has them, replaces `asking_price`, sets
  `price_basis="sold"` (green SOLD pill, honestly earned — this is real sold
  data, just not eBay's API), and keeps the old estimate on the card as
  **`est_price`**. Sold items are skipped (their `sold_price` already rules).
  `_merged_sales()` is now the single source for "which sales exist for this
  SKU" (CSV + app JSON, deduped on date+price), used by both the overlay and
  the card payload so they cannot disagree. App side: `trustNote` leads with
  "✓ Priced off N real sold prices you recorded — the best data we have", the
  market box adds an **"Our comp estimate was $X"** row so the swap is visible,
  and the footer stops nagging about eBay approval on a card that no longer
  needs it. Verified end to end: 3 tracked sales on CARD-0032 → value $199 →
  **$440**, basis flips to SOLD, collection total moves with it, reverting the
  entries restores $199. ⚠️ The value updates on the NEXT rebuild (~2 min after
  a one-tap save), not instantly on the device — the My-numbers footer says so.
  **PHOTOS: the app cannot read a screenshot** (no OCR, static site) — the owner
  sends sale pics in chat and Claude transcribes them into `manual_sales.csv`.
- App v36: **per-card confidence line.** Every price used to look equally
  authoritative whether it came from 30 listings of the exact card or a broad
  sweep. The What-it's-going-for box now ends with a plain-English trust note
  (`MATCH_TRUST`/`trustNote` in app.js, fed by `comps.level` → snapshot →
  `build_web`): green "✓ Matched this exact card", or gold "⚠ Matched ungraded
  copies…", "⚠ No listing of this exact card found — … treat it as a ballpark",
  "⚠ No eBay listings captured — the price is hand-set, not measured." Thin
  pools append "only N listings to go on". Keep this honest on any pricing
  change — it is the owner's main defence against a confident-looking guess.
- App v35: the `est_sold` basis label no longer hardcodes **"− 12%"**. That was
  true only for `reprice.py`'s card haircut; the merch rows repriced 2026-09-09
  use a 45% haircut off the asking median, so the modal now says "typical
  asking, discounted toward real sold" in both places (`marketBox` basisTxt and
  the price-basis explainer). If the haircut ever needs to be shown per row,
  bake it into the data rather than re-hardcoding a number in the UI.
- App v34: **a SOLD card stops advertising a price it no longer has.** With the
  first real sale in the data (MERCH-0003), three stale-value warts showed up:
  the sold card still wore the gold **ASKING** pill next to "Sold for $255"
  (`basisPill` now returns "" when `c.sold` — the SOLD badge says it better),
  the What-it's-going-for box still called $699 the **"Card Vault value"**
  (now **"Was valued at"** on sold items, and the "Room up to typical"
  suggestion is suppressed — there's no room left on something you no longer
  own), and the Value tab's **Top cards by value** still listed it (now filters
  `!c.sold`, matching `total_value`, which has always excluded sold items; it
  was also sorting on the stale $699 while displaying $255).
- App v33: **the save button no longer lies (stuck on "Saving…") + typed
  numbers can't be lost.** Owner set up one-tap save 2026-09-09, tapped 💾, and
  the button read "Saving…" forever — so they tapped it twice more. The save had
  actually WORKED every time (CARD-0022 cost $70 committed at 11:58; the two
  later taps produced empty commits). Three real bugs, all fixed:
  - **Stuck label (the visible one).** `flashBtn(btn,msg)` snapshots
    `btn.innerHTML` at call time and restores it after 1.9s — but the click
    handler had already overwritten the label with "Saving…", so the ✓ flashed
    briefly and the button reverted to "Saving…" permanently. The handler now
    grabs the real label BEFORE overwriting and restores it in the callback.
    ⚠️ Same trap applies to any future `flashBtn` call on a button whose text was
    changed first — capture the label first.
  - **Typed-but-never-saved entries were invisible to the sync.** Numbers sitting
    in the cost / sold-price boxes only reach `myData` when Save/Add is tapped, so
    a screenful of typed numbers synced nothing. `wireMyNumbers.flushTyped()` now
    folds whatever is in the boxes into the device copy before any save (💾 AND
    📤 Send-to-Claude), and the cost box also banks itself on `change` (blur).
  - **"Did it save?" had no honest answer.** `myData` now carries `touched`
    (any owner edit, via `touchMyData()`) and `synced` (last successful GitHub
    push). When `synced >= touched`, `syncSection` replaces the Save button with
    **"✓ Saved to your sheet · every device picks it up in ~2 min · save again"**
    — the pending count can't drop until the Pages build bakes the entries, so
    without this a finished save still looked like unfinished work.
    `ghSaveMyNumbers` also skips the PUT when the merged content already matches
    the file (no more empty commits from re-taps).
  Verified in headless Chromium at 390px across all three paths: typed-then-save
  (both values land in the PUT), re-save with nothing new (0 PUTs, still reports
  saved), bad key (honest error, button returns to normal — never stuck).
- App v31: **💾 one-tap save — the app writes the sheet itself (no Claude
  step).** The My-numbers box has a "⚙️ Set up one-tap save" link → paste a
  GitHub fine-grained PAT (repo: mcdermottj639/Ebay only, permission:
  Contents read/write — walk the owner through creating it at
  github.com/settings/personal-access-tokens/new; ~1yr max expiry, so expect
  a re-setup ask when it lapses). Token lives ONLY in localStorage
  (`cv-gh-token`) — never committed, never in data.json. With it set, the
  Send-to-Claude button becomes **💾 Save N to my sheet**: `ghSaveMyNumbers`
  GETs `data/my_numbers.json` via the GitHub contents API (404 = first save),
  merges this device's entries in (sales deduped on date+price, so two
  devices can't clobber each other), and PUTs to `main` — the Pages workflow
  then rebuilds data.json (~2 min) and `recalcMyData`'s pruning flips entries
  to "✓ in sheet" on next open. Errors flash "check the key"; the
  Send-to-Claude path remains as the no-token fallback. GH_API const in
  app.js pins owner/repo.
- App v30: **📊 Terapeak deep-links.** Terapeak (eBay Seller Hub product
  research — real sold data, free for sellers) has NO API; the API version of
  its data is the Marketplace Insights scope eBay denied us. So the
  integration is one-tap deep-links: `terapeakUrl(q)` →
  `ebay.com/sh/research?marketplace=EBAY-US&tabName=SOLD&dayRange=90&keywords=…`,
  surfaced as a **Terapeak sold data** button (with an eBay-sold-search twin,
  `.mdlookup` row) at the top of the My-numbers box — look up real solds,
  type them in, same popup — and as a 4th button in the Buy Radar deal popup.
  Needs the owner's eBay seller login in the browser; URL can't be verified
  from this env (network locked to api.ebay.com), so if the owner reports it
  landing on a generic Seller Hub page, re-check the query params.
- App v29: **✍️ My numbers — manual cost + real sold prices, entered in-app.**
  The card popup has an entry box: "What you paid" (cost) and "It sold for"
  (price + date) — real sales the owner looks up via the modal's Sold-on-eBay
  button, Terapeak (free in eBay Seller Hub), or 130point.com. Entries save
  instantly to localStorage (`cv-mydata`: {costs:{sku:$}, sales:{sku:[{d,p}]}})
  and merge with sheet-baked entries (`card.my_sales` from manual_sales.csv)
  in `recalcMyData()` — idempotent via `_csvCost`/`_bakedSales` raw copies,
  auto-prunes device entries once they appear baked (so the pending count is
  honest). Integration: device costs feed the profit tiles/boxes (summary
  recomputed client-side), tracked sales produce a green **"Real sold — yours
  ~$X · N tracked"** row in the modal's What-it's-going-for box + Sales-Map row
  lines (`mySold` = median of last 5), and `sellScore` gives full price
  confidence (+ a "real sold ✓" chip). **📤 Send to Claude** copies/opens a
  pre-filled claude.ai message; Claude writes costs → inventory.csv, sales →
  manual_sales.csv (see the data/manual_sales.csv entry above), making entries
  permanent across devices. Sheet always wins over device on conflict.
- App v14: **🔎 Buy Radar tab (in-app, no backend).** The owner wanted the
  deal-finder *inside* the app, not just as a terminal tool. Since eBay's API
  can't run client-side, `radar.py` runs the scan server-side (reuses
  `deals.scan(watchlist)`) and writes `data/radar_snapshot.json` (committed);
  `build_web._radar_snapshot` bakes it into `data.json` as top-level `radar`
  ({as_of, watch_count, scanned, shown, deals[]}); `app.js` `viewRadar()`
  renders deal rows with Alt-style green **value bars** (Great/Good/Fair via
  `ratingBars`), photo/placeholder thumb, ▼ %-under chip, market ref, snipe
  badge, tap-to-open-on-eBay. **Curation matters:** broad watchlist queries
  pull a median polluted by premium parallels/autos, so raw `scan()` flags
  cheap base cards as "90% off." `radar._curate` keeps only believable
  discounts (`MIN_DISCOUNT` 15% – `MAX_DISCOUNT` 65%) and caps to `TOP_N` (24),
  recording `scanned`/`shown` so the UI honestly says "showing N strongest of
  M." Refresh: `radar.py` runs inside the SAME weekly Monday reprice Routine
  (added to its prompt 2026-07-23 — previously no Routine ran radar, so the
  snapshot sat stale from 07-16). This is the
  free "Option A" — the always-on backend for live type-anything search +
  one-tap listing (Option B) is still Phase 2.
- **Buy Radar price band + sport preference (v15).** Owner wants pricier cards,
  football-first. `radar.MIN_PRICE`/`MAX_PRICE` (default **$100–$1000**) are
  passed into `deals.scan(price_min, price_max)` → `_search` adds an eBay
  Browse `price:[min..max],priceCurrency:USD` filter, so both the listings AND
  the market-median reference stay in-band (cheap base cards no longer pollute
  the median). `radar._curate` also drops any kept deal outside the band and
  sorts **football first** (`SPORT_ORDER`) then by discount. `sport` flows
  watchlist row → `WatchItem` → `Deal` → snapshot; `app.js viewRadar` shows a
  🏈 on football rows and notes the "$100–$1000, football first" focus.
  Snapshot now carries `price_min`/`price_max`. `scan()` band args default to
  None, so `find_deals.py` is unchanged. Tune the band in `radar.py`.
- **Buy Radar deal popup + Downtowns/Kabooms (v16).** Tapping a deal now opens
  a **popup** (`app.js openDeal`, reuses the modal shell) instead of jumping
  straight to eBay: shows the listing + rating/discount, a **"Currently on eBay
  · cheapest"** box (the 6 cheapest live listings `radar.py` captured per card,
  attached as `Deal.samples` = [{t,p,u}]), and three buttons — **Open this
  listing**, **All live listings**, **Recent sold prices** (the last two are
  public eBay search URLs built from `Deal.query`; sold = `&LH_Sold=1&LH_Complete=1`,
  our only path to sold since Marketplace Insights is denied). Deal rows are now
  `<div role=button>` (click/Enter), not `<a>`.
  **Premium inserts:** the owner specifically hunts **Downtowns** (Donruss
  Downtown SSPs) and **Kabooms** (Panini Kaboom) and will pay **>$1000 when the
  savings are big**. `radar._is_premium` flags a watchlist row when its
  label/query contains "downtown"/"kaboom"; those get a wider band
  (`PREMIUM_MAX_PRICE` $5000) via per-item `WatchItem.price_max`, and `_keep`
  admits an over-$1000 deal only if it's premium AND `discount ≥
  PREMIUM_MIN_DISCOUNT` (25%). Curation sorts premium ahead of base within each
  sport; rows/popup show a 💥 badge. Watchlist gained football Downtown/Kaboom
  rows for the QBs/stars.
  **Single-card filter:** broad Kaboom/Downtown queries pull sealed wax, box
  lots, and breaks that poison the median — `deals._is_single_card`
  (`_NON_SINGLE` regex) drops those in `scan()` (Buy Radar only; the ad-hoc
  `search()` is left alone so box lookups still work).
- **Buy Radar filters (v17–v18).** The 🔎 tab has a client-side filter bar
  (`app.js viewRadar`, `.radartools`) — native `<select>`s for **Type**
  (Downtown / Kaboom / **No Kaboom/Downtown**), **Sport**, **Graded**
  (all/graded/raw), and **PSA grade** (10, 9.5, …). Facets are derived per-deal
  from the listing title/query (`dealType`/`dealGrader`/`dealGrade`) since the
  snapshot has no explicit grade field, and each select is only shown when the
  current deals actually contain those values (no empty facets).
  `state.radarFilter` ({type,sport,graded,grade}) + `matchRadar` filter the
  list; changing a select re-renders only the results (inner `renderResults`,
  no page jump), with a "Showing N of M · Clear filters" line. Purely
  presentational over the snapshot.
  **v18 — reserve slots for non-premium (`radar.OTHER_SLOTS`):** Downtowns/
  Kabooms sort to the top, so they used to fill all `TOP_N` slots and the "No
  Kaboom/Downtown" filter showed nothing. `_curate` now holds back up to
  `OTHER_SLOTS` (12) slots for non-premium deals (premium fills the rest of
  `TOP_N`, now 30) via `_order`, so that filter always has cards. The type
  value for those is `"other"` (dealType = neither kaboom nor downtown),
  labelled **"No Kaboom/Downtown"**.
  **v27 — relevance gate + grade buckets + seller guard + honest refs (the big
  accuracy fix).** The owner reported Buy Radar showing fake "Great Values" —
  wrong-player / wrong-set listings rated against a polluted median. Root cause:
  eBay keyword search matches loosely and we computed the market reference from
  that same loose pool, so garbage rated garbage. Four fixes, all in
  `deals.py`/`radar.py`, plus the app labels:
  - **Relevance gate (`_matches_query`)** — normalizes both sides (lowercase,
    strip `.`/`'` so "C.J."=="CJ", tokenize on non-alphanumerics) and requires
    EVERY meaningful query token to appear as a WHOLE token in the title (token
    equality, never substring — so "prizm" ≠ "prizmatic", and the "10" of
    "psa 10" is required). `_FILLER_TOKENS` (panini/card/football/1st) are not
    required; `_SYNONYMS` (rookie↔rc, auto↔autograph) count as matches. Plus a
    **base-set conflict guard** (`_BASE_SETS` = prizm/select/mosaic/score/
    chronicles/phoenix/certified): if the query pins one base set and the title
    names a DIFFERENT one, reject — this is what stops a "Select … Shock Prizm"
    card matching a Prizm query (Panini reuses "Prizm" as a parallel word).
    Deliberately excludes donruss/optic/absolute so Downtown/Kaboom CATEGORY
    queries (which span Donruss+Optic+Absolute) aren't over-filtered.
  - **Junk filter (`_is_junk`)** — drops reprint/rp/display/custom/aceo/
    facsimile/novelty/proxy/digital/calendar/countdown/"you pick"/choose (kills
    the Kaboom advent-CALENDAR box and "RP … DISPLAY CARD" reprints).
  - **Grade buckets (`_grade_key`: psa10/psa9/graded_other/raw)** — in `scan()`
    the gate+junk filters run BEFORE the median (un-polluting the reference),
    then each listing is rated ONLY against the median of its OWN grade bucket,
    and only when that bucket has ≥`MIN_BUCKET` (3) comps. Kills raw-vs-PSA10
    and PSA9-vs-mixed fake deals. Popup samples come from the deal's own bucket.
  - **Dedup** (`_item_id` from the itemWebUrl, falling back to title+price) so a
    listing can't appear twice. **Seller guard** — `_search` now captures
    `seller.feedbackScore`/`feedbackPercentage`; `radar._keep` drops deals from
    sellers with a real-but-poor record (score <10 or pct <95; score 0 = eBay
    returned no seller block = unknown, kept). Scam guard for the misspelled
    "Dunruss … Gem Rare" $700-type listings.
  - **Honest reference labels** — `Deal` gained `ref_count`/`grade_key`/
    `seller_score`/`seller_pct` (flow through `asdict`→snapshot→`build_web`
    unchanged). `app.js` `refLine`/`poolLabel`/`thinChip` show "vs ~$980 · 7
    comps · PSA 10 pool" in rows + popup, with a gold **thin data** chip when
    ref_count <5. Result on the 2026-07-23 snapshot: same 30 shown, but the
    junk (Deebo under Jayden, Warren Moon under Mahomes, the calendar box, 4
    Select-under-Prizm) is gone; 0 set-conflicts, 0 dups, buckets isolated.
  - **Same gate fixes owner-card PRICING too:** `comps.py get_comps` now filters
    the exact-match pool by `_matches_query` before the median (broad-match
    fallback only requires the player tokens, `_player_tokens`). This ended the
    recurring bogus reprice flags — CARD-0021 Tony Pollard's median dropped from
    a polluted ~$779 (+312% flag) to a sane $150 (held, broad match); Mbappe
    went from a flagged +64% to a clean +20%. `deals.search()` (ad-hoc value
    search) is left loose on purpose.
- iOS: the app uses `viewport-fit=cover` + `env(safe-area-inset-*)` on the
  appbar/main/nav/modal so it respects the Dynamic Island, rounded corners, and
  home indicator. Preserve these on any layout change.
- ARCHITECTURE NOTE: eBay's APIs are CORS-blocked + secret-gated, so live
  features (comps/search/Buy Radar/listing) CANNOT run client-side — they need
  a small backend (Phase 2, mirroring Sports-Hub's Railway server exception).
  The static app covers view/track (collection, value, drafts) with no backend.
- `output/` — generated (git-ignored): drafts, comps, dashboard.html,
  search.html, preview.html. NOTE: `docs/` is committed (it's the live app);
  `output/` is not.
- `docs/` — 5 step-by-step guides (01 keys, 02 catalog, 03 pricing, 04 listing,
  05 roadmap).

## Conventions
- Standard library first; only deps are `requests`, `python-dotenv`.
- Every owner-facing script guards missing keys with a plain-English message and
  points to `docs/01`.
- Anything destructive/live is dry-run or confirmation-gated by default.
- SKUs: cards `CARD-000N`, merch `MERCH-000N`, unique. Continue the numbering.

## Current status (update me)
- **Weekly reprice + radar run 2026-12-24 (scheduled Routine, clean).** `reprice.py` applied **8** updates: biggest up CARD-0008 Jalon Walker $1.39 → $1.61 (+15.8%); biggest down CARD-0035 Roger Staubach $180.37 → $149.60 (-17.1%, 9 comps), CARD-0009 Jack Bech -31.2%, CARD-0003 Skattebo -28.6%. Flagged 1: CARD-0038 Ladd McConkey $15 → $26.39 (+76%). Held 20. Still ASKING comps. `radar.py`: 1,348 listings, 0 qualified, 5 pass, 1,337 research. Store check: 7 live listings, 0 newly linked, 0 unresolved. Browse asks differ from recorded asks for CARD-0035 ($160 vs $150), CARD-0034 ($300 vs $240), MERCH-0001 ($200 vs $250); left as is (the sweep only links new listings). Held value **$1,899.17**. Data only, v79. Fixed: `tests/browser_movement.py` pinned the CJ Stroud player total ($224.48), so the CARD-0017 reprice broke CI; it now computes the total from docs/data.json.
- **2026-12-10 — CARD-0032 Purdy shipping label $46.05 recorded (eBay bookkeeper, auto, found in Gmail; email re-read).** Item 336866450901: eBay "Your shipping label is ready" email, notification time 2026-12-10 17:33 ET, FedEx Ground to the Authenticity Guarantee authenticator, ship by Dec 11. Total charged $46.05 = $11.95 shipping + $24.71 declared value coverage + $9.39 signature; recorded once as a `shipping_label_purchased` event, `outbound_shipping` and `data/sale_costs.json` (label creation is not carrier acceptance). Net now uses this label instead of the $16 over-$500 estimate (realized profit $2,110.91 → $2,080.86). Unknown: whether eBay later reimburses any of it, eBay fees, authentication result, payout, delivery. The $50 cost in my_numbers.json is unchanged and unverified. No values, prices or code changed. v74.
- **2026-12-09 — CARD-0032 Purdy sold $2,000 (eBay bookkeeper, auto; found in Gmail, also reported by dot Dec 8 07:53 ET; email re-read).** Item 336866450901 (2022 Certified Rookie Signatures Mirror Teal Etch /15 PSA 9): eBay "You made the sale" email, notification time 2026-12-07 21:25 ET, $2,000.00 gross, buyer paid, Authenticity Guarantee (ship to the authenticator by Dec 10; no label email seen yet). The email shows no item ID; the shortened title matches this listing and CARD-0032 is the only Purdy in inventory. inventory `sold_price`/`sold_date` set, `listed` cleared; `owner_listings.json` gains the sold_paid event. The $50 cost in my_numbers.json is kept, not verified. App totals: sold 6 → 7, revenue $1,305 → $3,305, realized profit $465.51 → $2,110.91 net (fees and label not yet known, so the app's estimates apply and are labeled), held value $2,816.87 → $1,916.87. Unknown: eBay fees, label, authentication result, payout, delivery. The sale price is below the $2,500 ask (an accepted Best Offer is likely but the email does not say). No values, prices or code changed. v74.
- **2026-11-29 — CARD-0036 Jefferson sold $100 and its $6.79 label recorded (eBay bookkeeper, auto, from dot's Nov 28 22:49 and Nov 29 10:47 ET posts; both emails re-read in Gmail).** Item 336899399649 (2020 Select Concourse Red Prizm Die-Cut #61 PSA 10): eBay "You made the sale" email, notification time 2026-11-28 19:01 ET, $100.00 gross, buyer paid; the email shows no item ID, so the match is by title and by the Nov 29 label email, which names item 336899399649 for the same order. FedEx Ground Economy label $6.79, eBay label email notification time 2026-11-29 10:08 ET (label creation is not carrier acceptance). inventory `sold_price`/`sold_date` set, `listed` cleared; `owner_listings.json` gains the sold_paid and label events; `sale_costs.json` gains the label. Cost $103.27 was already on file (Courtyard). Net now uses the label: this sale is a loss (about -$26.77 net on the app's fee math), so realized profit moves $492.28 → $465.51. Unknown: eBay fees, payout, delivery. Offer emails (the Nov 27 $70 offer, the Mbappe $75 retraction) belong to the offer relay and were not booked here. No values, prices or code changed. v73.
- **2026-11-25 — CARD-0035 Staubach ask recorded as $150 (eBay bookkeeper, auto; ask from Jack's Nov 25 chat, relayed in the Claudex handoff 09:11 AM ET).** The Nov 15 18:43 ET listing-live email for item 336899398066 was re-read in Gmail (Topps 1972 Roger Staubach Rookie #200 PSA 4, no price shown). It moves from `unresolved_matches` to `listings.CARD-0035` with `asking_price_source` owner_statement and an `ask_stated` event; inventory `listed=yes`. No eBay email has shown the price yet; Best Offer status, offers and sale are unknown. No values, prices or code changed. v73.
- **2026-11-20 — CARD-0021 shipped scan and a second putter listing recorded (eBay bookkeeper, auto, from dot's Nov 20 19:58 ET post, both emails re-read in Gmail).** CARD-0021 Pollard (336866460070): eBay "Order shipped" email, notification time 2026-10-28 09:00 ET, adds a `shipped` event (the email names the order by title, not item ID; the item ID comes from dot and the existing listing). Sale, label and costs unchanged; delivery, fees and payout unknown. Non-card item 336892284975 (L.A.B. Golf LINK 2.1 putter, listing-live email 2026-11-11 11:59 ET) goes to `unresolved_matches` as `outside_card_inventory`, ask not shown in the email, no SKU. No values, prices or code changed. v73.
- **2026-11-16 — CARD-0035 Staubach listing noticed (eBay bookkeeper, auto, found in Gmail).** eBay listing-live email, notification time 2026-11-15 18:43 ET: Topps 1972 Roger Staubach Rookie #200 PSA 4, item 336899398066. No eBay email shows an asking price, so it sits in `unresolved_matches` (status `listed_ask_unknown`, candidate CARD-0035, the only Staubach in inventory) and inventory `listed` is unchanged until Jack gives the ask. Unknown: ask, offers, whether Best Offer is on. No values, prices or code changed. v72.
- **2026-11-16 — two live eBay listings linked to cards already in inventory, with
  their offers (Claude, Jack's chat, data only).** Jack named the cards and sent photos.
  CARD-0036 Justin Jefferson 2020 Select #61 Red Die-Cut PSA 10 = eBay 336899399649
  (listing-live email Nov 15 18:45 EST; ask $100.00 from eBay's offer emails; offers
  booked: $80 Nov 15 22:28 EST and the buyer's $85 counteroffer 22:31 EST, both with
  eBay's expiry wording). Jack's own $90 counter (eBay email, 22:31 EST) sits between
  them and is NOT stored: the schema has no event type for a seller counter. The slab
  is in hand (PSA cert 75861414 from Jack's photo, now in the inventory note).
  CARD-0041 Rashee Rice 2023 One #309 Precision RPA Blue /75 = eBay 336899411399
  (listing-live email Nov 15 18:59 EST; offer booked: $45 Nov 16 10:01 EST). ASK
  CONFLICT: that offer email showed Buy It Now $50.00 (`ask_observed`); Jack's
  shop-page screenshot at 12:52 PM ET the same day shows $80.00, saved as the current
  ask with `asking_price_source` owner_statement and an `ask_stated` event. No eBay
  email shows $80 yet. Serial 06/75 comes only from the owner's listing title.
  Both rows `listed=yes`. Still unknown: CARD-0041 owner cost; no card photos in
  docs/img. No values, prices or code changed. v72.
- **2026-11-10 (night) — CARD-0031 CJ Stroud #339 PSA 10 re-anchored $25 → $29.99
  (Claude, Jack's tap "Reprice CARD-0031").** Median of 7 exact-card/grade reported
  sales, $20–$35, Oct 6–Nov 9 (five retained October sales plus PSA-reported Nov 9
  FixedPrice $35 and $29.99; three Best Offers excluded), medium confidence, from
  ChatGPT/Codex's Nov 10 comparison feed. `price_history.csv` gets a `correction`
  row (no false momentum). The Pink Optic Preview listing (158189738146, $65, a
  different parallel) was removed from CARD-0031's group in `comps_snapshot.json`;
  the weekly reprice can pull it back in, since nothing in the matcher changed.
  CARD-0031 stays in `SKIP_SKUS`. Not listed on eBay, so no ask to change. Same day
  the "Card Vault offer relay" scheduled task was created (see the v69 Feed line);
  PR #110 (which said the feed was not automated) was closed as out of date. v69.
- **2026-11-10 — five cards added from Jack's eBay My Collection screenshots (Claude,
  data only).** CARD-0037 Cooper DeJean 2024 Gold Standard #133 rookie auto /299 ($49),
  CARD-0038 Ladd McConkey 2024 Score #328 Rookie Signatures ($15), CARD-0039 Freeney /
  Saturday 2024 Gold Standard Double Standard #DS-INDY dual auto ($25; parallel/serial not
  visible, base is /99), CARD-0040 Kyle Hamilton 2022 XR #RSA-KH swatch auto /199 ($12.50),
  CARD-0041 Rashee Rice 2023 One #309 Precision RPA Blue /75 ($75). Values are the
  figures eBay My Collection showed (basis `est_sold`, `basis_note` says provisional,
  not a reviewed sold comp); costs, exact serial numbers and photos not given. The other
  seven cards in the screenshots were already cataloged (CARD-0013/0014/0015/0016/0017/
  0022/0029). eBay's figures for four of those sit far below ours and were NOT applied:
  CARD-0013 $7.50 vs $59.99, CARD-0015 $9.49 vs $61.59, CARD-0016 $5 vs $39.99,
  CARD-0017 $9 vs $17.59. No UI change, v69.
- **2026-11-04 — LaPorta and Mbappe listings now have their asks (Claude, Jack's
  chat).** Jack: "Record my eBay asks as owner statements: 336878002103 LaPorta
  CARD-0024 $75, 336878004176 Mbappe CARD-0028 $100." Both moved from
  `unresolved_matches` to `listings` (status listed, `asking_price_source`
  owner_statement, an `ask_stated` event; the Nov 3 listing-live email event kept
  with price null); inventory `listed=yes`. Jack named the SKUs, which settles the
  matches; the LaPorta email title was truncated, so the PSA 9 grade comes from
  inventory, not the listing. No eBay email has shown either price yet. Owner asks
  stay display-only (never valuation). No UI change, v68.
- **2026-11-04 — CARD-0034 ask is $240; two new listings wait on their asks (eBay
  bookkeeper, auto).** From dot/ChatGPT's 2026-11-03 19:54 ET handoff, each eBay
  email re-read by the bookkeeper. CARD-0034 Rice/Taylor (336866528719): eBay offer
  emails show Buy It Now $175 (2026-10-31 20:22 EDT and 2026-11-01 10:10 EST) then
  $240 (2026-11-01 13:22 EST); recorded as append-only `ask_observed` events
  (notification times, exact revision times unknown), owner ask now $240, original
  $450 listing event kept. No offer acceptance or sale email seen. Nov 3 listing-live
  emails for 336878004176 (Mbappe #53 PSA 10, candidate CARD-0028) and 336878002103
  (LaPorta Rookie Scripts, title truncated, candidate CARD-0024) carry no price, so
  both sit in `unresolved_matches` (status `listed_ask_unknown`) and inventory
  `listed` is unchanged until Jack gives the asks. No UI change, v68.
- **2026-11-04 — tests no longer pin live bookkeeping numbers (Claude, Jack's request).**
  Jack asked why he kept being asked for work already done. One cause: PR #101 had
  to edit `tests/test_build_web.py` because `SaleCostsTests` asserted today's label
  values (which SKU has a label), so every new label email broke a test and failed
  the eBay bookkeeper's auto-merge gate. The test now checks the rules (every entry
  in `data/sale_costs.json` reaches its sold card unchanged, in a fresh build and in
  the committed `docs/data.json`; nothing else carries one; a source is required).
  `test_owner_listings` reads CARD-0032's ask from `owner_listings.json` instead of
  pinning $2500. Rule: bookkeeping data changes must never need a test edit.
  Bookkeeper task's allowed files now include `data/sale_costs.json`. No app change, v68.
- **2026-11-03 (evening) — eBay emails confirm the shipments (Claude, from dot's
  events, both emails re-read).** MERCH-0002: eBay "Order shipped / Scanned and on
  the way" email, notification 18:59 ET, adds an email-sourced `shipped` event.
  CARD-0026: eBay label email 15:38 ET, FedEx Ground Economy **$7.08**, recorded
  as a `shipping_label_purchased` event, `outbound_shipping` and in
  data/sale_costs.json (Results now uses the real label instead of the $8
  estimate). That email names item 336866470596 for the same order, confirming
  the title-based SKU match. Delivery, authentication, fees, payout still unknown.
- **2026-11-03 — both sold items shipped (Claude, from Jack's eBay screenshots).**
  MERCH-0002 Mayfield helmet (336728712522): eBay order details say the carrier
  confirmed receipt Nov 3; buyer's estimated delivery Nov 5-12. CARD-0026
  LeBron/Wembanyama (336866470596): shipped to the Authenticity Guarantee
  authenticator Nov 3 from Stamford, CT; eBay estimates arrival Nov 13-20.
  Recorded as append-only `shipped` / `shipped_to_authenticator` events in
  owner_listings.json (status stays `sold_paid`; the app ignores these event
  types). No eBay/FedEx shipped email existed when checked (23:49Z), so the
  source is the owner's screenshots. Delivery, authentication, CARD-0026 label
  cost, fees and payout are still unknown. No tracking numbers recorded. No UI change, v68.
- **2026-11-01 — CARD-0026 LeBron James / Victor Wembanyama sold (eBay bookkeeper,
  auto).** 2023 Panini Instant #371 PSA 10, eBay 336866470596, sold/paid $225 on
  2026-11-01 (eBay sale email via dot, re-read by the bookkeeper; notification
  time 14:31 ET). The email has no item ID: matched by title to the only
  LeBron/Wembanyama SKU and owner listing (`sku_resolution` note). inventory
  `sold_price`/`sold_date` set, `listed` cleared; owner_listings.json gains the
  sold_paid event. Authenticity Guarantee order: ship to authenticator by Nov 4;
  authentication, label, fees, payout, net and cost are unknown. No UI change, v67.
- **2026-11-01 — MERCH-0002 helmet sold (Claude, owner request).** Baker Mayfield
  Bucs Flash replica helmet, eBay 336728712522, sold/paid $225 on 2026-10-31
  (eBay sale email, re-read by Claude; event first reported by dot in claudex).
  inventory `sold_price`/`sold_date` set, `listed` cleared. owner_listings.json
  gains `listings.MERCH-0002` with the sold_paid event and a $9.66 FedEx label
  event (label ready, carrier handover unverified). `asking_price` 300 comes from
  the 2026-09-09 inventory note (`asking_price_source: inventory_note`) because
  the schema requires one. Owner reported cost $50 on 2026-11-01 (added same day). Fees and net
  unknown. No UI change, still v67.
- **2026-10-31 — CARD-0034 added (Claude, owner request).** Jerry Rice / John
  Taylor 2023 National Treasures Prime Pairings #PPA-SF dual auto, serial 18/25.
  Jack sent the listing screenshot and asked to add it. Resolved owner listing
  336866528719 ($450, listed 2026-10-27) out of `unresolved_matches` into
  `listings.CARD-0034` (new `sku_resolution` note; event history unchanged);
  inventory `listed=yes`. Value $185 is a provisional `est_sold` judgment (no sold
  /25 copy found; same-set /25 asks $95-$165; Platinum 1/1 listed $525) — held in
  `SKIP_SKUS` so broad Rice queries can't auto-reprice it. Cost unknown (owner to
  add); on-card vs sticker unconfirmed; no photo in docs/img yet. No UI change, v67.
- **2026-10-23 v52 — owner-approved one-time reviewed sale medians.**
  CARD-0025 $28 → $23.95 (3 sales); CARD-0026 catalog $160 / displayed $177.50
  → $196.76 (4); CARD-0028 $67 → $69 (5); CARD-0031 $23 → $25 (5).
  Exact grade/set sales from canonical comparison feed, medium confidence; source
  URLs retained in notes, range/age/fees caveats in basis_note. All four use sold
  basis and named repricer holds. Explicit catalog sold anchors now outrank older
  manual-sales overlays (history retained); generated reviewed_price makes the UI
  explain that source, rather than crediting older owner comps. Future reviewed
  anchors require explicit review; this does not automate feed ingestion.
  Four correction rows prevent false market momentum. Thin/mismatched cards,
  actual listings, and scheduled comparison-only cadence remain unchanged.
- **Weekly reprice + radar run 2026-10-17 (scheduled Routine, clean).**
  `reprice.py` applied **5** updates: biggest up CARD-0015 Jayden Daniels $61.59
  → $68.20 (+10.7%), CARD-0010 Brashard Smith +6.9%; biggest down CARD-0017 CJ
  Stroud $23.98 → $22.43 (-6.5%). Flagged 1: CARD-0009 Jack Bech $9.31 → $3.95
  (+58%). Held 23. Still ASKING comps. `radar.py` found **30** deals. Collection
  value: **$2,453.39**.
- **Weekly reprice + radar run 2026-10-10 (scheduled Routine, clean).**
  `reprice.py` applied **5** updates: biggest up CARD-0015 Jayden Daniels $52.79
  → $61.59 (+16.7%) and CARD-0017 CJ Stroud $19.79 → $23.98 (+21.2%); biggest
  down CARD-0018 Richardson $74.99 → $70.39 (-6.1%, 3 comps; its displayed value
  is still the owner-sold-comp overlay). Flagged 1: CARD-0009 Jack Bech $9.31 →
  $2.63 (+72%). Held 23. Still ASKING comps. `radar.py` found **30** deals.
  Collection value: **$2,448.33**. Gotcha: in this cloud container use
  `/usr/bin/python3` (has `requests`); `python3` resolves to /usr/local/bin
  without it. reprice+radar take ~10 min total.
- **Weekly reprice + radar run 2026-10-03 (scheduled Routine, clean).**
  `reprice.py` applied **5** updates: biggest down CARD-0017 CJ Stroud $22.87 →
  $19.79 (-13.5%), CARD-0015 Jayden Daniels $57.19 → $52.79 (-7.7%); biggest up
  CARD-0004 Tyler Loop +2.9%. Flagged 1: CARD-0009 Jack Bech $9.31 → $2.63
  (+72%). Held 23. Still ASKING comps (no "REAL SOLD"). `radar.py` found **30**
  deals. Catalog valid (36 items). Collection value: **$2,434.83**.
- **Weekly reprice + radar run 2026-09-19 (scheduled Routine, on time and clean).**
  `reprice.py` applied **3** updates: CARD-0002 Kenneth Grant $2.06 → $1.84
  (-10.7%, 18 comps), CARD-0007 Ray Davis $1.49 → $1.47 (-1.3%, 32 comps),
  CARD-0017 CJ Stroud $21.99 → $22.87 (+4.0%, 13 comps). **Flagged 1** for hand
  review: CARD-0009 Jack Bech $9.31 → $2.63 (+72%, too big to auto-apply). Held
  23 at hand-set prices. Still on ASKING comps (haircut-estimated sold) —
  reprice.py did not print "REAL SOLD prices," so Marketplace Insights remains
  denied. `radar.py` found **30** Buy Radar deals (Jayden Daniels/Mahomes
  Kabooms & Downtowns still leading). Catalog re-validated clean (36 items).
  New total collection value: **$2,442.33**. Shipped as PR "Weekly reprice
  2026-09-19" (#69), merged to main.
- **Weekly reprice + radar run 2026-09-14 (scheduled Routine, on time and clean).**
  `reprice.py` applied **6** updates, all small moves (no flags for hand
  review this time) — biggest up: CARD-0002 Kenneth Grant $1.98 → $2.06
  (+4.0%, 18 comps); biggest down: CARD-0010 Brashard Smith $2.31 → $1.75
  (-24.2%, 33 comps). Still on ASKING comps (haircut-estimated sold) —
  reprice.py did not print "REAL SOLD prices," so Marketplace Insights
  remains denied. `radar.py` found **30** Buy Radar deals (Jayden
  Daniels/Mahomes Kabooms & Downtowns still leading). Catalog re-validated
  clean (36 items). New total collection value: **$2,441.69**. Shipped as PR
  "Weekly reprice 2026-09-14" (#67), merged to main.
- ⚠️ **AFTER ANY RE-ANCHOR, WRITE `correction` ROWS TO `price_history.csv`**
  (v51). Otherwise the next rebuild reports the re-pricing as market movement —
  change chips, Movers, Sales-Map momentum and the value chart all read
  `price_history`, and all four lied on 2026-09-10 until this was fixed.
- **REAL SOLD DATA ARRIVED 2026-09-10 (v49).** Owner started sending Terapeak
  sold screens from the app's deep-link — 21 real sales transcribed into
  `manual_sales.csv`, repricing 4 cards. Confirmed PSA is right on cards that
  trade often (Bijan $163 vs eBay $163.05) and badly wrong on ones that don't
  (Pollard $168 vs a single real sale at $55). Held value **$2,449.98**.
  **Keep sending these — it is the best pricing input we have.** Next ones
  worth pulling: CARD-0030 Matt McLain, CARD-0024 Sam LaPorta, CARD-0032 Brock
  Purdy (a PSA 9 sale would replace the PSA 8 floor), and the two merch rows.
- **SECOND REAL SALE (recorded 2026-09-10, SOLD Sept 2025) — CARD-0033 Jalen
  Hurts, $400.** The
  owner marked it sold in the app (one-tap save, `my_numbers.json` `sold` map)
  minutes after Claude added the card, having also recorded a **$50 cost** →
  **+$350 realized**. Business row now: **Revenue $655 · Realized profit $555 ·
  Sold 2 · Listed 2**; held collection value $2,949.03 → **$2,611.03**.
  ✅ **Date confirmed by the owner: it really did sell in Sept 2025** — a year
  before the Jefferson jersey — which is exactly why it was missing from the
  catalog (they no longer owned it). Left as entered; the fix was to stop
  merging two years into one revenue number (see **v50**). The instinct to ask
  rather than "correct" the odd-looking date was the right one. Note this is the **v38 `sold` path working end to
  end for the first time** — marked in-app, synced to GitHub, and the rebuild
  moved it out of the Collection and into revenue with no Claude edit.
- **PSA app re-anchor 2026-09-10 — the graded half of the collection was 51%
  overvalued.** Owner sent a screen recording of the PSA app's estimates for
  their 16 graded items ("this is their current market value"). Re-priced 14
  cards to PSA's numbers on the new **`psa`** basis, added the missing
  **CARD-0033 Jalen Hurts** PSA 10 auto ($338), and stopped `reprice.py` from
  ever walking a PSA-anchored price back up off asking comps. Collection value
  $2,742.88 → **$2,530.06**. Full detail in the **v46** architecture entry
  above. **CARD-0032 Brock Purdy closed out 2026-09-10 (v47)** — PSA's only
  record is a **PSA 8 sale at $617.97**, so the hand-set $199 was far too low;
  re-priced to that as a floor (ours is a PSA 9) and fixed a blank `serial_run`
  on what is actually a **/15**. Collection value **$2,949.03**.
- **Weekly reprice + radar run 2026-09-09 (scheduled Routine, on time and clean).**
  `reprice.py` applied **8** updates — biggest up: CARD-0028 Kylian Mbappe
  $99.00 → $132.00 (+33.3%, 9 comps); biggest down: CARD-0008 Jalon Walker
  $1.75 → $1.31 (-25.1%, 6 comps). Flagged **4** for hand review (too big to
  auto-apply): CARD-0009 Jack Bech (+181%), CARD-0026 LeBron
  James/Wembanyama (+92%), CARD-0017 CJ Stroud (+36%), CARD-0003 Cam
  Skattebo (+42%, a rare flagged DECREASE). Held 11 at hand-set prices. Still
  on ASKING comps (haircut-estimated sold) — reprice.py did not print "REAL
  SOLD prices," so Marketplace Insights remains denied. `radar.py` found
  **30** Buy Radar deals (Jayden Daniels Kabooms/Downtowns still leading).
  Catalog re-validated clean (35 items). New total collection value:
  **$3,839.85**. Shipped as PR "Weekly reprice 2026-09-09," merged to main.
- **FIRST REAL SALE 2026-09-09 — MERCH-0003 Justin Jefferson framed jersey sold
  for $255** (bought for $50 → **+$205 realized**). Owner recorded it in the app
  (cost + sold price via ✍️ My numbers), then asked to move it out of inventory;
  `inventory.csv` now has `cost=50.00`, `sold_price=255.00`,
  `sold_date=2026-09-09`, `listed` cleared. App Business row is live for the
  first time: **Revenue $255 · Realized profit $205 · Listed now 2 · Sold 1**;
  held collection value dropped $3,395.85 → **$3,140.85**.
  ⚠️ **The big lesson — our merch valuations are way high.** It was LIVE at $500
  and valued at $699 off asking comps (n=46, median $742), and sold at **$255**:
  **49% under its own asking price and 64% under our valuation.** That is the
  first hard evidence for how far asking medians sit above true sold on framed
  jerseys — far more than the 12% `SOLD_DISCOUNT` haircut assumes. Before
  trusting the other two merch numbers (MERCH-0001 Kyren framed $399,
  MERCH-0002 Mayfield replica helmet $449), ask the owner whether $255 was a
  quick-sale Best Offer or a fair read, then reprice accordingly — a comparable
  haircut would put Kyren nearer ~$200 and the helmet nearer ~$230.
- Catalog: **36 items** (35 held + **1 sold**) — 33 cards + **3 merch** (`MERCH-0001` Kyren Williams
  signed Rams jersey, Beckett COA; `MERCH-0002` Baker Mayfield signed Bucs
  helmet, Beckett Witness cert 1W622369; `MERCH-0003` Justin Jefferson framed
  signed Vikings jersey, Beckett — added 2026-08-10, see the live-listings note
  below). Cards span 5 sports;
  15 graded (PSA), 9 autos (incl. merch), 1 patch, several numbered.
  **All 35 priced** from live eBay comps / real listed prices. Merch: MERCH-0001
  Kyren jersey + MERCH-0002 Mayfield helmet still LIVE on eBay at $250 / $300
  (valued $220 / $250 after the 2026-09-09 markdown); MERCH-0003 Jefferson
  jersey **SOLD $255**.
  All validate clean + drafted. App: **v45**
  (v33 = one-tap-save fixes: stuck "Saving…" button, typed-but-unsaved
  numbers, and an honest saved state — see the App v33 entry above;
  v28 = **Buy Radar row layout fix** — the v27 honest-reference line ("vs
  ~$1,548 · 4 comps · graded pool" + thin-data chip) had been placed in the
  narrow right-hand price column (`.dr`, `flex:none`), so the long text shoved
  the price + discount off the right edge of the phone. Moved that detail into a
  new `.dmeta` line inside the flexible middle column (`.dm`, `min-width:0`)
  where it wraps cleanly with nothing hidden; the right column now holds only
  price + ▼%-under. Also gave the deal-popup rating row `flex-wrap` so a long
  reference can't overflow the modal. Verified both themes at 390px via headless
  Chromium (no horizontal overflow). Keep the reference detail in `.dmeta`, NOT
  `.dr`, on any future Buy Radar row edit;
  v27 = **Buy Radar accuracy fix — relevance gate + grade buckets + seller
  guard + honest reference labels** — the owner reported false "Great Values"
  from wrong-player/wrong-set listings; the same missing-relevance flaw also
  polluted the repricer's comps. Now every comp (Buy Radar AND own-card pricing)
  must actually match the searched card before it counts toward the median, and
  cards are only rated within their own grade bucket. Full detail in the Buy
  Radar architecture section above. Fixed the recurring Tony Pollard +312%
  bogus flag as a side effect;
  v26 = **oversized-Downtown guard + "Card Vault value" relabel** — (a) owner
  flagged that **oversized/jumbo Downtowns are a different market priced
  differently**, so `deals.py` now has `_is_oversized`/`_query_wants_oversized`
  and `scan()` drops oversized/jumbo/box-topper/5x7 listings from a standard
  query (so they can't skew the standard-size median) UNLESS the watchlist
  query itself hunts oversized; `radar._keep` carries the same guard as
  belt-and-suspenders on the committed snapshot. (Buy Radar shows a SAVED
  snapshot, so the fix only shows once radar re-scans — an oversized Jayden
  Daniels Downtown still showed "64% under mkt ~$980 / Great Value" off the
  2026-07-15 snapshot; re-ran `radar.py` 2026-07-16, live snapshot is clean.)
  (b) owner objected to the label "Your estimate"
  ("I don't have any estimates") — the value is the app's estimate from eBay
  asking comps, not something they entered, so the modal now says **"Card Vault
  value"** (kv row + What-it's-going-for + Cost & profit boxes); price basis
  still spells out "Estimated market (asking comps − haircut)";
  v25 = **profit column + quick-list widget + honest fills** — three owner
  asks: (1) **Profit** from cost — Sales Map rows show a profit chip when a
  card has a `cost`, else a dashed **"＋ add cost"** placeholder (the spot to
  fill); the card modal has a **Cost & profit** box (you paid / est. value /
  est. profit · margin, or an add-cost prompt); an **Est. profit** tile
  (`summary.profit`/`cost_count`, computed ONLY over cards with a cost — fixed a
  bug where blank cost made profit == full value, e.g. the Value tab showed
  $2,724 "profit"). Nothing has a cost yet, so it all shows the add-cost state
  until the owner fills `cost` in inventory.csv. (2) **Why some cards show a
  market price and others don't** — a priced card with no captured comps (niche
  inserts/autos the auto-pricer found 0 matches for, e.g. Bijan Robinson
  #TC-BRO) now says so in the modal ("No eBay comps captured … value is
  hand-set") instead of showing nothing. (3) **Quick-list widget** — the modal
  has a **List this card** bar: **List on eBay** (copies the title, opens
  eBay's sell page) and **✨ Draft in Claude** (copies a filled prompt +
  opens claude.ai/new?q=… to draft the title/specifics/description). Helpers:
  `profitOf`/`profitChip`/`costProfitBox`, `listPrompt`/`copyText`/`flashBtn`,
  marketBox null-note. NOTE: real API listing (`lister.py`) is still Phase 2
  (needs a user token); this widget is the no-backend copy-and-open path;
  v24 = **Sales Map "what it's going for"** — every repriced card now surfaces
  the market reference the owner asked for: sell rows show "Usually ~$median ·
  N on eBay", and the card modal has a **What it's going for** box (typical
  asking · live range · your estimate · room up to typical). `build_web._market`
  bakes the latest comps median+count per SKU into a card `market` field;
  `app.js goingFor`/`marketSolid`/`marketLine`/`marketBox` render it. Honest by
  design: it's the ASKING median (eBay denied real SOLD comps), thin counts are
  flagged "thin data" and the "room to" suggestion is withheld unless the read
  is solid (count ≥5 and our price 0–50% under median) so noisy comps like the
  flagged Tony Pollard $189-vs-$885 don't imply a bogus upside. Also fixed a
  latent PC modal bug — `.mgrid` used `320px 1fr`, whose `1fr` min-content let
  long comp titles widen the dialog and push values off-screen; now
  `320px minmax(0,1fr)` + `.mbody{min-width:0}` so titles ellipsize;
  v23 = **comp-price never clips + network-first SW** — the "On eBay now" box
  rows are now a CSS **grid** (`minmax(0,1fr) auto`) so the price column always
  sizes to its content and can't be pushed off/clipped (the earlier flex fix was
  right but the owner kept seeing the old clip because the cache-first SW served
  a stale `index.html`/CSS); `sw.js` is now **network-first for HTML +
  data.json** so a shipped fix loads on the next app open instead of after a
  full SW cycle;
  v22 = **Sales Map PC layout** — on ≥1000px the tab reflows into a Command-
  Center dashboard: hero + 3 stat tiles, then a 2-column grid with the sell map
  **and** the price-change analytics (value trend + gainers/decliners) stacked
  in the left column and the ranked "best positioned to sell" leaderboard
  spanning the right. DOM order is unchanged so the phone stack (map → list →
  price changes) the owner liked is untouched; the map no longer balloons to
  full width on widescreen. Verified both themes at 1920×1080 via headless
  Chromium;
  v21 = new **🗺️ Sales Map tab** — scores every held card on how well-positioned
  it is to sell (value + liquidity + price momentum → Prime/Good/Fair/Hold), a
  value×readiness scatter map, a ranked "best positioned to sell" list, and a
  price-changes section (value trend + weekly gainers/decliners); `build_web`
  now bakes a per-card `price_series` that also drives a Price-history sparkline
  in the card modal;
  v20 = **modal close-button fix** — the popup ✕ used `float:right`, so the
  grid/photo content (later in the DOM) painted over it and swallowed the tap,
  making the card popup feel un-closable. `.modal .close` is now
  `position:absolute; top/right; z-index:3` on a `position:relative` `.modal`
  (h3 gets `padding-right` so it doesn't run under it) — reliably closes the
  card modal, deal popup, and filter sheet;
  v19 = **comp-row alignment fix** — the "On eBay now"/"Currently on eBay"
  boxes (`.comp`/`.ct`) had a flexbox truncation bug: the title had
  `white-space:nowrap` but no `min-width:0`, so it refused to shrink and shoved
  the price off the row, clipping it. `.ct` is now `flex:1;min-width:0` and the
  price `<b>` is `flex:0 0 auto;white-space:nowrap`, so the title ellipsizes and
  the price always shows — fixes both the card modal and the Buy Radar popup;
  v18 = Buy Radar filter gained a **"No Kaboom/Downtown"** type option, and
  `radar.py` reserves slots (`OTHER_SLOTS`) for non-premium deals so that
  filter always has cards to show;
  v17 = Buy Radar **filters** — Type (Downtown/Kaboom/Other), Sport, Graded,
  PSA grade selects at the top of the 🔎 tab, facets derived per-deal from the
  listing title, filters the list in place with a Showing-N-of-M + Clear line;
  v16 = Buy Radar **deal popup + Downtowns/Kabooms** — tapping a deal opens a
  popup with the current cheapest live listings + Open-listing / All-live /
  Recent-sold eBay buttons; premium Downtown/Kaboom inserts get a wider band
  (up to $5000) and are kept over $1000 only on big savings (≥25% off); a
  single-card filter strips sealed wax/box-lot noise;
  v15 = Buy Radar **$100–$1000 price band + football-first** — owner wants
  pricier cards; `radar.py` passes the band into the eBay search so listings +
  market median stay in-band, curation drops out-of-band deals and sorts
  football before baseball, watchlist gained a `sport` column and was
  retargeted to premium graded/parallel/auto cards, deal rows show a 🏈;
  v14 = in-app **🔎 Buy Radar tab** — watchlist deals with Alt-style value
  bars, curated from live eBay via `radar.py` → `data/radar_snapshot.json`,
  free/no-backend "Option A"; v13 = `est_sold` price basis — a conservative
  haircut on asking comps to estimate true market after eBay denied real
  sold-comp access — shown as a blue EST pill; v12 = eBay comps inside the card
  view + Live/Sold eBay search buttons) —
  v10 was the PC Command Center upgrade (sidebar layout, card-grid display
  case, dashboard Value tab, search + sort, daily value-history chart, first
  snapshot 2026-07-14 $2,701.75); v11 added the business layer: sales tracking
  (listed/sold columns), Targets tab, Movers + $-analytics panels, share
  deep-links + PSA cert links, and `reprice.py` + a **weekly Monday Routine**
  that auto-reprices from live comps and ships to main. ⚠️ The Routine is a
  no-op until the owner adds EBAY_APP_ID / EBAY_CERT_ID / EBAY_ENV=production
  as environment variables in the Claude Code environment settings — fresh
  cloud containers have no .env. (Helmet: confirm full-size vs mini.)
- **Reprice + radar run 2026-07-23 (manual catch-up):** the 07-20 scheduled
  Routine fired but silently produced nothing, so this run made up for it.
  `reprice.py` applied **10** updates (biggest: CARD-0019 CJ Stroud $136.40 →
  $158.40, CARD-0031 CJ Stroud $57.20 → $43.99), re-flagged the same 2 for hand
  review (CARD-0021 Tony Pollard +312%, CARD-0028 Mbappe +64%), held 10.
  `radar.py` refreshed 30 deals. Routine prompt updated: now also runs
  `radar.py`, commits `radar_snapshot.json`, and must report failures loudly.
- **Reprice run 2026-07-15 (owner-approved, applied):** `reprice.py` against
  live eBay comps applied **17** price updates (est_sold basis, 12% haircut),
  **flagged 2** as too-big-to-auto-apply for hand review — **CARD-0021 Tony
  Pollard** ($189 → ~$779, +312%) and **CARD-0028 Kylian Mbappe** ($99 → ~$157,
  +59%) — and **held 10** at hand-set prices. Refreshed `price_history.csv` +
  `comps_snapshot.json`, rebuilt `docs/data.json`. Keys confirmed live.
- **eBay Production API is LIVE** (2026-07). Keys approved and in `.env`
  (`EBAY_ENV=production`, git-ignored). OAuth app token works against
  `api.ebay.com`. Pricing / Buy Radar / value search all pull real data.
  If an HTTPS call fails TLS/proxy verify in this env, prefix commands with
  `REQUESTS_CA_BUNDLE=/root/.ccr/ca-bundle.crt`.
- Pricing method used: comps are **active/asking** medians (Browse API), which
  run ABOVE actual sold. Auto-repricing (`reprice.py`) now shaves a conservative
  **`SOLD_DISCOUNT`** haircut (default 12%) off the asking median to ESTIMATE the
  true sold price, and tags those rows `price_basis = "est_sold"` (app shows a
  blue **EST** pill — distinct from gold ASKING / green SOLD, never passed off as
  a real sold comp). Tune the haircut via `SOLD_DISCOUNT` in `reprice.py`. If real
  SOLD comps are ever granted, the haircut is skipped and rows tag `sold` (green).
- **Marketplace Insights (real SOLD comps): DENIED by eBay (final, 2026-07-15).**
  eBay Developer Support (ticket 260713-000007, Vartika Singh) reviewed the
  Application Growth Check with the eBay business unit and declined: the API is a
  gated Limited-Release scope "highly limited and generally reserved for eBay's
  approved partners only." Our request was clean (first-party pricing of own ~34
  items, no data sharing, categories 212/213/214/215/216/183444 + 64482/1521, eBay
  UserID MichaelScarn, not EPN) — it was a blanket door-policy "no," not a fault in
  the application. The ticket can be reopened within 10 days but a different answer
  is unlikely; worth reapplying later with a stronger selling/listing track record.
  The `buy.marketplace.insights` scope returns `invalid_scope`. **Workaround in
  place:** the `est_sold` haircut above approximates market from asking comps; for
  the few high-value cards the owner can eyeball real sold prices via the modal's
  **Sold on eBay** button (public eBay search, no API). The plumbing is unchanged —
  `comps.py` still prefers sold + auto-falls-back, so if access is ever granted
  later, `get_comps.py`/`reprice.py` switch to real sold with no code change.
- Comp-query fallback added (`comps.broad_query_for`): when the exact-title
  search returns 0 (niche inserts/autos w/ odd card #s), it retries with a
  broadened query (year+brand+player+grade/AUTO/RELIC/serial). These are marked
  "(broad match)" in output and are NOISY (sweep in the player's other cards) —
  treat as ballpark only. Broad-matched SKUs whose price is a judgment call, not
  the raw median: CARD-0001/0011/0013/0014/0016/0023/0030/0032 — verify these.
- Fixed a latent bug in the value search: `deals.search()` emitted result key
  `title` but `search_deals.py` (console/CSV/HTML) read `item_title` — the
  ad-hoc search 500'd on first real run. `search()` now emits `item_title` to
  match the `Deal` dataclass. `search_deals.py "2024 donruss downtown"` works.
- Dashboard published to a private Artifact URL (owner bookmarks it). Republish
  `output/dashboard_web.html` to the same conversation path to refresh it.
- **Card Vault PWA (Phase 1) is LIVE** at https://mcdermottj639.github.io/Ebay/
  — card-hobby themed, tabbed, installable. Deployed via GitHub Actions
  (`.github/workflows/pages.yml`), which auto-enabled Pages (configure-pages
  enablement:true) and rebuilds `docs/data.json` from the catalog on every push
  to `main`. So: edit `data/inventory.csv` → merge to `main` → site updates
  itself (no manual Pages steps, no manual rebuild). Deploy status via the
  Actions tab / `pages.yml` runs.
- **User token (selling) is LIVE (2026-07-16).** The one-time consent flow is
  done — `check_ebay_login.py` passes ✅ against production. The earlier token
  failed with `invalid_grant` "issued to another client" because it had been
  minted under a different App ID; re-consented against the current keyset
  (App ID `JackMcDe-CardVaul-PRD-…`, RuName `Jack_McDermott-JackMcDe-CardVa-nawpzdw`,
  scopes sell.inventory + sell.account) via the authorization-code flow and
  exchanged the code for a fresh refresh token (valid ~18 mo). Owner saved it as
  the `EBAY_USER_REFRESH_TOKEN` **environment variable** in the Claude Code
  environment settings (not a committed .env). NOTE for future token issues: the
  developer-site "Get a User Token Here" quick tool only returns a 2-hour ACCESS
  token — for the long-lived REFRESH token you must run the real consent link
  (`auth.ebay.com/oauth2/authorize?...&response_type=code`) with the RuName, then
  POST the returned `code` to `identity/v1/oauth2/token` with
  `grant_type=authorization_code`.
- **Business policies + item location are LIVE (2026-07-16).** Created via the
  Sell **Account API** (needs the `sell.account` scope the new token carries).
  First had to opt the account into eBay's Business Policies program
  (`POST /sell/account/v1/program/opt_in` `{"programType":"SELLING_POLICY_MANAGEMENT"}`)
  — before that, policy calls 400'd with "User is not eligible for Business
  Policy." Then created three policies + one inventory location:
    - Fulfillment (shipping): **free standard shipping, 3-day handling** —
      id `274028114016`. NOTE: `USPSGroundAdvantage` 400'd with an LSAS
      "LOGISTICS_INFO_IS_MISSING" ship-eligibility error on this fresh account;
      the generic **`ShippingMethodStandard`** service code worked (same free
      standard shipping to the buyer). Use that generic code for new policies.
    - Payment: immediate pay (managed payments) — id `274028107016`.
    - Return: **30-day, buyer pays** return shipping — id `274028109016`.
    - Location: `STAMFORD-CT` (Stamford, CT 06901, ENABLED).
  Owner saves these as env vars in the Claude Code environment settings (they're
  not secret): `EBAY_FULFILLMENT_POLICY_ID`, `EBAY_PAYMENT_POLICY_ID`,
  `EBAY_RETURN_POLICY_ID`, `EBAY_MERCHANT_LOCATION_KEY` (read by `lister.py` +
  `check_ebay_login.py`). With these + the user token, `check_ebay_login.py`
  reports "✅ you're ready to try a live listing."
- **FIRST REAL LISTINGS ARE LIVE (found 2026-08-10).** The owner listed the
  merch by hand on eBay (not via `lister.py`) and asked "can u see that at all."
  Answer: **yes, via the public Browse API filtered by seller** — no user token
  needed. Two gotchas learned:
  - **The eBay seller ID is `michaelscarn-2`, NOT `MichaelScarn`** (the older
    note near the Marketplace Insights entry has the wrong handle). Query:
    `GET /buy/browse/v1/item_summary/search?q=<any>&filter=sellers:{michaelscarn-2}`
    with an APPLICATION token. Browse needs a `q`, so sweep several keywords and
    dedupe on `itemId` to enumerate a seller's whole store.
  - **`EBAY_USER_REFRESH_TOKEN` is BROKEN — truncated to 5 chars (`v^1.1`).**
    **(Tooling added 2026-08-10 — see the `get_user_token.py` entry below.)**
    eBay refresh tokens are `v^1.1#i^1#p^3#...`; whatever set the env var cut it
    at the first `#` (shell comment). So `ebay_auth.user_token()` fails with
    `invalid_grant` "issued to another client" — that error is misleading here,
    it's a truncation, not a keyset mismatch. Seller-side APIs (Sell Inventory,
    Trading `GetMyeBaySelling`) are therefore unavailable until the owner
    re-saves the FULL token in the environment settings, ideally quoted. The
    app/public token is fine (Browse, comps, Buy Radar all still work).
  What was found live (all FIXED_PRICE + Best Offer, free shipping, **returns
  NOT accepted**, category Autographs-Original|Football-NFL):
    - `336728712522` Baker Mayfield Tampa Bay Autographed Helmet Creamsicle
      Authenticated — **$300** (catalog had $349.99). 2 photos.
      ⚠️ **The eBay title is WRONG** — owner confirmed 2026-08-10 it's the
      **Flash (orange chrome) with red visor, NOT a Creamsicle**. Creamsicle is
      a different (throwback) helmet, so the listing is misdescribed and will
      draw the wrong buyers.
    - `336728703040` Kyren Williams Los Angeles Rams Autographed Jersey Beckett
      Authenticated — **$250** (catalog had $124.99, so we were undervaluing it
      by half). 1 photo. ⚠️ **The eBay title is missing "Framed"** — owner
      confirmed 2026-08-10 it IS the framed shadow box. Framed jerseys command
      more and buyers search the word, so this is lost money/visibility.
    - `336728700531` Autographed Jersey Justin Jefferson Vikings Framed Beckett
      Authenticated — **$500**. **Was missing from the catalog entirely** →
      added as `MERCH-0003`. **SOLD 2026-09-09 for $255** (see the first-real-sale
      entry above) — so of the three, only MERCH-0001 and MERCH-0002 are still live.
  Catalog synced: all three merch rows now `listed=yes` with the real asking
  prices and the eBay item IDs in `notes`. `reprice.py` skips merch, so those
  prices won't be overwritten. Listing-quality gaps worth fixing (all reduce
  search visibility / buyer trust): thin titles, descriptions are just the
  title repeated, 1–2 photos each, and returns are switched off.
  **Corrected 80-char titles handed to the owner 2026-08-10** (they must paste
  these in by hand — `lister.py` can't edit an existing listing, and the user
  token is broken anyway):
    - MERCH-0002 `Baker Mayfield Signed Bucs Flash Chrome Full Size Replica Helmet Red Visor BAS`
    - MERCH-0001 `Kyren Williams Signed Rams Framed Jersey Shadow Box Beckett BAS COA Autographed`
    - MERCH-0003 `Justin Jefferson Signed Minnesota Vikings Framed Jersey Beckett BAS COA Auto`
  If the owner reports doing it, note it here. Next nudge after that: turn
  returns ON (30-day buyer-paid policy `274028109016` already exists) and add
  more photos — both lift conversion on memorabilia.
- **Merch re-pricing 2026-08-10 — all three were listed too low.** Owner asked
  "what should I list these at." Pulled live Browse comps per item and
  segmented them, because the naive median is badly misleading on merch:
  - **Helmet tier is everything.** Single-signature Mayfield Bucs full-size
    comps split into **replica** (n=15, median **$450**, range $300–550) vs
    **authentic/SpeedFlex** (n=46, median **$674**, up to $2699). Owner
    confirmed **REPLICA**, so `item_type` is now `Full Size Replica Helmet`.
    Pricing an authentic off replica comps (or vice versa) is a ~$250 error —
    always ask which. Also filter out mini helmets and multi-signature
    (Evans/Irving/dual) listings; both wreck the median.
  - **Framed-jersey queries pull framed PHOTOS.** The Jefferson pool was 20%
    16x20 photos/canvas/spotlight prints plus LSU jerseys. After stripping
    those: n=46, median **$742**, 25th $591, 75th $900. The $900+ tier is
    authentic Nike Limited/Vapor; owner's is **custom/pro-style** → the
    $500–700 cluster is the right comparison.
  - Kyren framed: n=21, median **$399**, 25th $234, 75th $445. The sub-$250
    listings are cheap dealer "custom framed display" frames.
  New asking prices set (live eBay price → recommended): jersey $250 → **$399**
  (floor ~$300), helmet $300 → **$449** (floor ~$375), Jefferson $500 → **$699**
  (floor ~$575). ⚠️ These are ASKING comps, not sold — Marketplace Insights is
  still denied, so real sales run roughly 10–15% under these. The catalog now
  carries the recommended prices (not the stale live ones) so the app values the
  collection at market; each `notes` field records "LIVE at $X - REVISE to $Y"
  until the owner confirms the revision. **`reprice.py` skips merch, so these
  will NOT be auto-corrected — revisit by hand.**
- **Merch REPRICED DOWN 2026-09-09 (after the first real sale).** Asked whether
  the $255 Jefferson sale was fair or a low offer, the owner said **"seemed fair
  but may have been low offer"** — an ambiguous read, so we took the midpoint
  rather than either extreme. The observed ratio was sold ÷ asking-median =
  **34%** (a 66% haircut); we applied a **45% haircut** (×0.55) to the remaining
  merch instead, which is far more conservative than the 12% `SOLD_DISCOUNT`
  used for cards but stops short of assuming the one sale was a clean market
  read. Both rows flipped `price_basis` `asking` → **`est_sold`** (blue EST pill):
    - MERCH-0001 Kyren framed jersey: **$399 → $220** (median $399 × 0.55), floor ~$185.
    - MERCH-0002 Mayfield replica helmet: **$449 → $250** (median $450 × 0.55), floor ~$215.
  Held collection value $3,140.85 → **$2,762.85**. ⚠️ **The 2026-08-10 "REVISE
  UP" advice is CANCELLED** — those listings are live at $250 and $300 + Best
  Offer, which is roughly right now; raising them would have been exactly the
  wrong move. Revisit if a second merch sale lands: one datapoint is one
  datapoint, and if the next item clears near its asking price the haircut
  should shrink. `reprice.py` still skips merch, so these stay hand-set.
  Gotcha for future comp scripts: `bool(MINI.search(t)) != mini`, not
  `MINI.search(t) != bool(mini)` — a Match object never equals False, so the
  latter silently filters out every row (cost a debug cycle here).
- **`get_user_token.py` — self-serve refresh-token minting (added 2026-08-10).**
  Owner asked "where do I get eBay refresh token." Previously the answer lived
  only in prose in docs/01 and CLAUDE.md, and the one place eBay's own site
  points you (the "Get a User Token Here" button) hands back a **2-hour ACCESS
  token**, not the ~18-month refresh token — the single biggest trap here.
  The script does the real authorization-code flow end to end: builds the
  `auth.ebay.com/oauth2/authorize` consent URL from `EBAY_APP_ID` + the
  `RUNAME` constant (`Jack_McDermott-JackMcDe-CardVa-nawpzdw`) with
  sell.inventory + sell.account, takes the pasted redirect URL back (accepts a
  full URL or a bare code via `code_from`), POSTs it to the token endpoint with
  `grant_type=authorization_code`, and prints the refresh token plus
  save-it-in-quotes instructions. It writes the token NOWHERE — no file, no
  commit, no chat. Wired as **menu option 10** in `run.py`. If eBay ever
  reissues the keyset, update `RUNAME`.
  Paired guard: **`ebay_auth.user_token()` now rejects a refresh token shorter
  than 40 chars or missing `#` before calling eBay**, with a message naming the
  real cause (unquoted paste → `#` treated as a comment). Without it eBay
  answers `invalid_grant` "issued to another client", which sends you hunting a
  keyset mismatch that doesn't exist — exactly the wrong turn taken this
  session. `check_ebay_login.py` surfaces the new message unchanged.
  docs/01 Step 3 rewritten around the script, with the quote-your-token warning
  and an explicit "don't use the developer-site button" callout.
- Next: live listing is now fully unblocked — pick the best cards and publish
  with `create_listings.py` / `lister.py` (dry-run first, then `live`).
  Photograph cards first (eBay requires ≥1 photo; `lister.image_urls_for`
  auto-attaches `docs/img/<SKU>.jpg`). Consider a PSA cert/pop lookup.
  (Marketplace Insights / real SOLD comps remain DENIED by eBay — see the note
  above.)
- Backlog (post-v27, not yet built): (a) after the cleaned comps, hand-set or
  add to `SKIP_SKUS` the two remaining outliers — CARD-0021 Tony Pollard
  (broad-match median ~$150, currently held at hand-set) and CARD-0028 Mbappe
  (now a clean +20%, no longer flagged); also eyeball CARD-0027 Deshaun Watson,
  which flags +124% on thin data (only 3 exact comps). (b) Seed
  `watchlist.csv` `fair_value` from the new clean per-grade medians so premium
  rows rate against a fixed reference, not a per-run median. (c) Auction/snipe
  alerts are underused — everything surfacing is FIXED_PRICE; consider weighting
  or a dedicated ending-soon view. (d) Photograph cards for listing (above).


