# Card Vault: what each file does

> **ARCHIVE / REFERENCE — not default context.** Moved word for word from the repo-root `CLAUDE.md` (d5b38f6) on December 24, 2026. Where this text and the root `CLAUDE.md` disagree, the root page wins.

> Open it when: you change any file, script, key or saved setting. Search first (`grep -n "word" claude-notes/architecture.md`), then read those lines.

<!-- original lines 798-1694 -->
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


