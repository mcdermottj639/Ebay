# Card Vault: status log

> **ARCHIVE / REFERENCE — not default context.** Moved word for word from the repo-root `CLAUDE.md` (d5b38f6) on December 24, 2026. Where this text and the root `CLAUDE.md` disagree, the root page wins.

> Open it when: you book a sale, a listing, a label or a reprice run, or you ask what was recorded and when. New status lines go at the top of this file. Search first (`grep -n "word" claude-notes/status-log.md`), then read those lines.

<!-- New status lines go directly below this line, newest first. Never below the "original lines" marker: tests/test_project_notes.cjs checks that the text under it is unchanged. -->
- **2026-12-31 — CARD-0028 Mbappe shipping label $7.08 recorded (eBay bookkeeper, auto, found in Gmail by the bookkeeper; email re-read).** Item 336878004176 (2018 Donruss Kylian Mbappe #53 PSA 10): eBay "Your shipping label is ready" email, notification time 2026-12-31 14:40 ET, FedEx Ground Economy, ship by Dec 31, total charged $7.08. Recorded in `data/sale_costs.json` (label) and `data/owner_listings.json` (`shipping_label_purchased` event, `outbound_shipping` 7.08). Still unknown: carrier acceptance, delivery, eBay fees, payout and the purchase cost.
- **Weekly reprice + radar run 2026-12-31 (scheduled Routine, clean).** `reprice.py` applied **7** updates: biggest up CARD-0009 Jack Bech $4.39 → $5.72 (+30.3%, 44 comps), CARD-0002 Kenneth Grant +14.3%; biggest down CARD-0008 Jalon Walker $1.61 → $1.46 (-9.3%), CARD-0015 Jayden Daniels $52.79 → $48.39 (-8.3%). Flagged 2 (not applied): CARD-0003 Cam Skattebo $1.75 → $3.07 (+75%), CARD-0038 Ladd McConkey $15 → $26.39 (+76%). Held 19. Still ASKING comps (no Marketplace Insights). `radar.py`: 1,377 listings, 0 qualified, 5 pass, 1,366 research. Store check: 6 live listings, 0 newly linked, 0 unresolved. Browse asks differ from recorded asks for CARD-0035 ($160 vs $150) and CARD-0034 ($300 vs $240); left as is (the sweep only links new listings). Held value $1,840.17 → **$1,837.73**. Data only, no version change.
- **2026-12-31 — two saved values raised to the best eBay offer on record (Claude, Jack's chat: "Raise them").** CARD-0024 LaPorta $53.00 to $60.00 (offer Nov 4), CARD-0029 Cunningham $232.00 to $235.00 (offer Nov 10). Held value $1,830.17 to $1,840.17. No ask, listing or sale changed. v82.
- **2026-12-27 — CARD-0028 Mbappe sold $100 (eBay bookkeeper, auto; found in Gmail by the bookkeeper and posted by dot Dec 27 07:54 ET; email re-read).** Item 336878004176 (2018 Donruss Kylian Mbappe #53 PSA 10): eBay "You made the sale" email, notification time 2026-12-27 06:53 ET, $100.00 gross, buyer paid, ship by Dec 30. The email shows no item ID; its shortened title matches this listing and CARD-0028 is the only Mbappe in inventory. inventory `sold_price`/`sold_date` set, `listed` cleared; `owner_listings.json` gains the sold_paid event. Unknown: purchase cost (not on file), label, eBay fees, payout, delivery. No values, prices or code changed. v81.

<!-- original lines 1702-2305 -->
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



