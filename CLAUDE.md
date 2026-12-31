# CLAUDE.md — working notes for this repo

Guidance for Claude Code when working in this project. Keep this file current.

This page holds what every job needs. The whole old file is in `claude-notes/`, moved word for word on December 24, 2026. The table at the end says which notes file to open for which job.
Release notes go at the top of `claude-notes/release-log.md`, and status lines (a sale, a listing, a label, a reprice run) at the top of `claude-notes/status-log.md`, not on this page. `docs/` is the live site, so notes never go there.

## What this is
A spreadsheet-driven toolkit for running a **sports-card + merch business on
eBay**, built for a **non-technical owner**. The owner mostly edits a CSV and
sends card photos; Claude does the rest (cataloging, pricing, drafting,
listing, deal-finding). Python 3, standard-library-first, no framework.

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

## Buying, prices and research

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

- `data/buy_policy.json` is the authoritative cost/hurdle configuration. Both dollar profit and ROI must pass AFTER selling fees, purchase tax/shipping, promotion reserve, outbound costs, contingency, owner time and capital allowance.
- Discovery price cap is NOT a buy ceiling.
- Three deduplicated primary sold prices <=90d, newest <=30d, reviewed condition, seller history, <=48h observed availability and known shipping are required to qualify.
- Asking/guide prices NEVER become resale estimates.
- Keep collection-price research and repricer separate. Never buy, bid, submit an offer, change listings or collection prices from this workflow.
- Missing fees/shipping never become zero.

## Owner records, listings and privacy

- owner listing/sale bookkeeping may be published; comparison research must still never automatically reprice cards or edit live eBay listings.
- Do not guess new cards, quantities, a sale, or a zero price. Ambiguous matches remain pending.
- Keep owner asking prices separate from `inventory.csv.asking_price` (legacy market-value field), price_basis, market comps and price history.
- Preserve owner costs and my_numbers overlays; only fill/update from explicit owner evidence. Keep unknown fees/shipping/net profit null, never invent them.
- Do not publish raw emails, Gmail IDs, buyer names/addresses, order IDs or tokens.
- Emailed offers: the offer AMOUNT and TIMING are public data now, like asks and costs. Still never anywhere: the buyer's name/handle/feedback, order or message details, Gmail IDs.
- **Privacy rule**: offer terms live only in `cv-selling-v1` on the device (`plans[sku].offer`). Never in my_numbers.json, inventory, docs/data.json, the comparison feed or this repo. (private offer plans)
- **No marketplace action**: nothing accepts, counters, declines, messages a buyer, edits a listing or records a sale.
- Never buy, send offers/messages or create/revise live listings from this workflow.
- Widget file: Never: buyer names or handles, order or message details, Gmail IDs, cost, profit, fees or notes.
- `my_numbers.json`: Never put secrets in it (it's committed + its numbers are public in docs/data.json anyway).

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

## Conventions
- Standard library first; only deps are `requests`, `python-dotenv`.
- Every owner-facing script guards missing keys with a plain-English message and
  points to `docs/01`.
- Anything destructive/live is dry-run or confirmation-gated by default.
- SKUs: cards `CARD-000N`, merch `MERCH-000N`, unique. Continue the numbering.

## Tests and releases

- `python -m unittest discover -s tests -v`, `node --test tests/*.cjs`, `python check_catalog.py`, `python build_web.py`, then `python tests/browser_movement.py` for anything on screen. GitHub runs the same on every pull request.
- A release raises one number in five places: `docs/app.js`, `docs/index.html`, `docs/manifest.webmanifest`, `docs/sw.js` and `app_version` in `docs/data.json` (the build writes the last one). The cache test has to match.

## Which notes file to open

| Before you | Open |
|---|---|
| Change any file, script, key or saved setting | `claude-notes/architecture.md` (search for the file name) |
| Touch Buy Radar, targets, sold evidence or the buying limits | `claude-notes/sourcing.md`, then "Pricing compliance" in `claude-notes/release-log.md` |
| Book a sale, a listing, an offer or a label | "Owner listing/email reconciliation" and "Email offers" in `claude-notes/release-log.md`, then add the line to `claude-notes/status-log.md` |
| Touch a screen, value moves, net profit or the widget, or ask why something is the way it is | `claude-notes/release-log.md` (search by version, file or feature) |
| Ask what was recorded and when | `claude-notes/status-log.md` |
| Want the old top of this page | `claude-notes/overview.md` |

`claude-notes/MIGRATION.json` lists every moved block with its hash, and `tests/test_project_notes.cjs` checks them.
