#!/usr/bin/env python3
"""Generate the web app's data from your catalog.

Writes:
  docs/data.json      — the live data the Card Vault PWA reads (served by GitHub Pages)
  docs/widget.json    — a small public summary for the Home Screen widget (no buyer
                        details, cost or profit; see build_widget)
  output/preview.html — a single self-contained file (data + CSS + JS inlined) so
                        you can preview the exact app look locally or via a shared link

Run it with:   python3 build_web.py
"""

import csv
import json
import math
import re
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent / "src"))
from ebaytools import catalog, titles  # noqa: E402

ROOT = Path(__file__).parent
DOCS = ROOT / "docs"
OUTPUT = ROOT / "output"
DATA = ROOT / "data"


def _num(v: str) -> float:
    try:
        return float(str(v).replace("$", "").replace(",", "").strip())
    except ValueError:
        return 0.0


def _money(cards, field):
    return sum(_num(getattr(c, field)) for c in cards)


# --- Net profit (mirrors docs/selling.js saleBreakdown, v68) -----------------
# Fees on price + buyer-tax allowance (13.25% cards / 13.6% merch, 2.35% above
# the $7,500 threshold, + $0.40 per order), outbound label ($8, or $16 over
# $500) and $2 supplies, all from data/buy_policy.json. A label/fee read from an
# eBay email (data/sale_costs.json) replaces the planning number. Before income
# tax. tests/test_build_web.py pins Python == JS on the same inputs.
MERCH_FEE_RATE = 0.136


def _sale_policy():
    path = DATA / "buy_policy.json"
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}


def _net_profit(price, cost, sku, policy, recorded=None):
    """Net profit on one sale at `price`, or None when it can't be computed."""
    need = ("fee_rate", "per_order_fee", "resale_buyer_tax_rate", "supplies",
            "outbound_shipping", "outbound_shipping_premium")
    if price is None or price <= 0 or cost is None or any(k not in policy for k in need):
        return None
    rec = recorded or {}
    rate = MERCH_FEE_RATE if sku.upper().startswith("MERCH-") else policy["fee_rate"]
    thr = policy.get("fee_threshold") or 7500
    above = policy.get("fee_rate_above") or 0
    base = price * (1 + policy["resale_buyer_tax_rate"])
    fees = rec.get("fees")
    if fees is None:
        fees = round(min(base, thr) * rate + max(0, base - thr) * above + policy["per_order_fee"], 2)
    label = rec.get("label")
    if label is None:
        label = policy["outbound_shipping_premium"] if price > 500 else policy["outbound_shipping"]
    return round(price - cost - round(fees + label + policy["supplies"], 2), 2)


def _status(card):
    return "priced" if card.asking_price.strip() else "needs_price"


# Image types we recognize in docs/img/, best-quality first.
_IMG_EXTS = ("jpg", "jpeg", "png", "webp")


def _image_for(sku):
    """Relative path to a card's photo if one exists in docs/img/<sku>.<ext>.

    Owner just drops a photo named after the SKU — no spreadsheet edit. Returns
    "" when there's no photo, so the app falls back to a themed placeholder.
    """
    for ext in _IMG_EXTS:
        if (DOCS / "img" / f"{sku}.{ext}").exists():
            return f"./img/{sku}.{ext}"
    return ""


def _price_basis(card):
    """'sold' (real sold comps the owner recorded), 'psa' (the PSA app's own
    market estimate), 'est_sold' (asking comps, haircut to estimate market),
    'asking' (active listings), or '' if unpriced."""
    basis = card.price_basis.strip().lower()
    if basis in ("sold", "psa", "est_sold", "asking"):
        return basis
    return "asking" if card.asking_price.strip() else ""


def _line(card):
    """The grey subtitle line shown under the player name in the app."""
    if card.is_merch():
        return " · ".join([p for p in [card.team, card.item_type] if p])
    num = ("#" + card.card_number) if card.card_number else ""
    return " ".join([p for p in [card.year, card.brand, card.set, num, card.parallel] if p])


# "PSA cert 83143720" / "cert #1W622369" in the notes → cert number for links.
_CERT_RE = re.compile(r"cert(?:ificate)?\s*#?\s*([A-Za-z0-9]{6,})", re.IGNORECASE)


def _cert_for(card):
    m = _CERT_RE.search(card.notes or "")
    return m.group(1) if m else ""


def _price_changes():
    """Per-SKU price movement from data/price_history.csv (written by
    reprice.py). Compares today's price to the oldest snapshot within the
    last ~8 days (so weekly runs show week-over-week movement)."""
    path = DATA / "price_history.csv"
    if not path.exists():
        return {}
    today = datetime.now(timezone.utc).date()
    per_sku: dict[str, list] = {}
    corrected: dict[str, tuple] = {}    # sku → (age, price) of its latest correction
    with path.open(newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            try:
                d = datetime.strptime(row["date"], "%Y-%m-%d").date()
            except (KeyError, ValueError):
                continue
            age = (today - d).days
            price = _num(row.get("price", ""))
            sku = row.get("sku", "")
            if price <= 0 or not 0 <= age <= 8:
                continue
            if (row.get("kind") or "market").strip().lower() == "correction":
                # keep the most recent correction, and the price it re-based to
                if age <= corrected.get(sku, (99, 0))[0]:
                    corrected[sku] = (age, price)
            elif age > 0:
                per_sku.setdefault(sku, []).append((age, price))
    changes = {}
    for sku in set(per_sku) | set(corrected):
        # A change chip answers "did the MARKET move?". Once we have re-based a
        # card's price on better data, any comparison reaching back past that
        # point measures our own correction instead — CJ Stroud "▼38%" when
        # nothing about the card changed. So a correction REPLACES the baseline
        # with the price it re-based to. A correction made today (age 0) leaves
        # no baseline at all and the card shows no chip until the next real
        # observation, which is the honest answer rather than a made-up one.
        # NB day-granular ages can't order two rows from the same day, which is
        # exactly why the correction supplies the baseline instead of merely
        # capping it.
        corr = corrected.get(sku)
        if corr:
            age, price = corr
            if age == 0:
                continue
            changes[sku] = {"prev": price, "since": f"{age}d"}
            continue
        obs = sorted(per_sku.get(sku, []), reverse=True)   # oldest first
        if obs:
            changes[sku] = {"prev": obs[0][1], "since": f"{obs[0][0]}d"}
    return changes


def _price_series():
    """Per-SKU price-over-time series from data/price_history.csv (written by
    reprice.py). Returns {sku: [{d, p}, ...]} sorted oldest→newest, one point
    per date (last value wins, preserving a correction on that day). Basis and
    applied flags describe the saved value, not a newly verified market quote.
    Capped to the most recent 730 observations. Grows as weekly reprice runs
    append snapshots — with <2 points a card just shows 'tracking started'."""
    path = DATA / "price_history.csv"
    if not path.exists():
        return {}
    per_sku: dict[str, dict] = {}
    with path.open(newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            sku = (row.get("sku") or "").strip()
            date = (row.get("date") or "").strip()
            price = _num(row.get("price", ""))
            try:
                parsed_date = datetime.strptime(date, "%Y-%m-%d").date()
            except ValueError:
                continue
            if (not sku or parsed_date.isoformat() != date or
                    parsed_date > datetime.now(timezone.utc).date() or
                    not math.isfinite(price) or price <= 0):
                continue
            # `c` marks a point where we re-based the price on better data, so
            # the card view can say the step is a correction rather than
            # reporting it as the market moving.
            corr = (row.get("kind") or "").strip().lower() == "correction"
            previous = per_sku.setdefault(sku, {}).get(date, {})
            point = {"d": date, "p": round(price, 2)}
            basis = (row.get("basis") or "").strip().lower()
            if basis:
                point["b"] = basis
            applied = (row.get("applied") or "").strip().lower()
            if applied in ("yes", "no"):
                point["applied"] = applied == "yes"
            if corr or previous.get("c"):
                point["c"] = 1
            per_sku[sku][date] = point
    series = {}
    for sku, by_date in per_sku.items():
        pts = []
        for d in sorted(by_date):
            pts.append(by_date[d])
        series[sku] = pts[-730:]
    return series


def _market():
    """Latest market reference per SKU from data/price_history.csv — the comps
    median reprice.py saw and how many listings backed it. This is the "usually
    going for" number. NOTE: eBay denied us real SOLD comps (Marketplace
    Insights), so this is the ASKING market (active listings); our est_sold
    asking_price already haircuts it. Count matters — a thin count (few
    listings) means the median is noisy, so the app shows it and holds back the
    'room to' suggestion."""
    path = DATA / "price_history.csv"
    if not path.exists():
        return {}
    latest: dict[str, tuple] = {}  # sku -> (date, median, count)
    with path.open(newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            sku = (row.get("sku") or "").strip()
            date = (row.get("date") or "").strip()
            median = _num(row.get("median", ""))
            try:
                count = int(float(row.get("count", "") or 0))
            except ValueError:
                count = 0
            if not sku or median <= 0:
                continue
            if sku not in latest or date > latest[sku][0]:
                latest[sku] = (date, median, count)
    return {sku: {"median": round(m, 2), "count": c} for sku, (d, m, c) in latest.items()}


def _manual_sales():
    """Owner-entered REAL sold prices from data/manual_sales.csv (sku, date,
    price, note). This is the workaround for eBay denying the sold-comps API:
    the owner looks sales up (eBay sold search / Terapeak / 130point) and
    records them — in the app's card popup ("My numbers", synced here via
    Claude) or straight in the CSV. Returns {sku: [{d, p, n}, ...]} oldest
    first; the app treats these as real SOLD data (green)."""
    path = DATA / "manual_sales.csv"
    if not path.exists():
        return {}
    per_sku: dict[str, list] = {}
    with path.open(newline="", encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            sku = (row.get("sku") or "").strip().upper()
            price = _num(row.get("price", ""))
            if not sku or price <= 0:
                continue
            per_sku.setdefault(sku, []).append({
                "d": (row.get("date") or "").strip(),
                "p": round(price, 2),
                "n": (row.get("note") or "").strip(),
            })
    for sku in per_sku:
        per_sku[sku].sort(key=lambda s: s["d"])
    return per_sku


def _merged_sales(app_sales):
    """All tracked sold prices per SKU: the hand-kept CSV plus anything the app
    saved, deduped on date+price, oldest first. One helper so the value overlay
    and the card payload can never disagree about what the owner recorded."""
    per_sku = _manual_sales()
    for sku, arr in (app_sales or {}).items():
        have = {(s["d"], s["p"]) for s in per_sku.get(sku, [])}
        per_sku.setdefault(sku, []).extend(
            s for s in arr if (s["d"], s["p"]) not in have)
    for sku in per_sku:
        per_sku[sku].sort(key=lambda s: s["d"])
    return per_sku


def _my_numbers():
    """App-written data/my_numbers.json — costs + real sold prices the owner
    saves from the Card Vault app itself (the one-tap GitHub save, app v31).
    Shape: {"costs": {sku: price},
            "sales": {sku: [{d, p, n}]},     # comps — what OTHERS sold for
            "sold":  {sku: {d, p}}}          # the owner's OWN sale of the item
    Returns (costs, sales, sold); `sales` has the same per-sale shape as
    _manual_sales. The sales/sold split matters: a comp informs the value and
    the item stays in the collection, while an own-sale retires it into
    revenue. Absent until the first in-app save."""
    path = DATA / "my_numbers.json"
    if not path.exists():
        return {}, {}, {}
    try:
        raw = json.loads(path.read_text(encoding="utf-8"))
    except ValueError:
        return {}, {}, {}
    costs = {}
    for sku, p in (raw.get("costs") or {}).items():
        v = _num(str(p))
        if v > 0:
            costs[sku.strip().upper()] = round(v, 2)
    sales: dict[str, list] = {}
    for sku, arr in (raw.get("sales") or {}).items():
        for s in arr or []:
            price = _num(str((s or {}).get("p", "")))
            if price <= 0:
                continue
            sales.setdefault(sku.strip().upper(), []).append({
                "d": str(s.get("d") or "").strip(),
                "p": round(price, 2),
                "n": str(s.get("n") or "").strip(),
            })
    sold: dict[str, dict] = {}
    for sku, rec in (raw.get("sold") or {}).items():
        price = _num(str((rec or {}).get("p", "")))
        if price <= 0:
            continue
        sold[sku.strip().upper()] = {"d": str(rec.get("d") or "").strip(),
                                     "p": round(price, 2)}
    return costs, sales, sold


def _comps_snapshot():
    """Per-SKU comp listings saved by reprice.py (data/comps_snapshot.json).
    Returns ({sku: {source, broad, items}}, as_of_date)."""
    path = DATA / "comps_snapshot.json"
    if not path.exists():
        return {}, ""
    try:
        snap = json.loads(path.read_text(encoding="utf-8"))
        return snap.get("cards", {}), snap.get("as_of", "")
    except ValueError:
        return {}, ""


def _app_version() -> str:
    """Read APP_VERSION out of docs/app.js (single source of truth: the app)."""
    try:
        txt = (DOCS / "app.js").read_text(encoding="utf-8")
    except OSError:
        return ""
    m = re.search(r'APP_VERSION\s*=\s*"([^"]+)"', txt)
    return m.group(1) if m else ""


def _apply_provenance(snap):
    """Display-side guard for snapshots written before the provenance rule:
    a 'primary' sale without allowed provenance (or citing an ebay.com page /
    130point) shows as unverified, and a row that no longer has enough primary
    sales cannot stay a qualified buy. Nothing is deleted."""
    from ebaytools.buy_radar import provenance_problem
    need = (snap.get("policy") or {}).get("min_primary_sales", 3)
    for c in snap.get("candidates", []):
        ev = c.get("evidence") or {}
        sales = ev.get("sales") or []
        for sale in sales:
            if sale.get("source_type") == "primary":
                problem = provenance_problem(sale)
                if problem:
                    sale["source_type"] = "unverified"
                    sale["provenance_issue"] = problem
        if sales:
            ev["primary_count"] = sum(x.get("source_type") == "primary" for x in sales)
            ev["unverified_count"] = sum(x.get("source_type") == "unverified" for x in sales)
            if ev["primary_count"] < need and ev.get("confidence") == "medium":
                ev["confidence"] = "low"
        if c.get("status") == "qualified" and ev.get("primary_count", 0) < need:
            c["status"] = "research"
            c["reasons"] = ["Sold evidence lacks allowed provenance"] + list(c.get("reasons") or [])
    snap["deals"] = [c for c in snap.get("candidates", []) if c.get("status") == "qualified"]
    snap["shown"] = len(snap["deals"])
    if isinstance(snap.get("summary"), dict):
        for k in snap["summary"]:
            snap["summary"][k] = sum(c.get("status") == k for c in snap.get("candidates", []))
    return snap


def _radar_snapshot():
    """Buy Radar deals saved by radar.py (data/radar_snapshot.json).
    Returns {as_of, watch_count, deals:[...]} — the app's 🔎 Buy Radar tab.
    Absent until the first keyed radar run, so the tab shows a friendly note."""
    path = DATA / "radar_snapshot.json"
    empty = {"as_of": "", "watch_count": 0, "scanned": 0, "shown": 0, "deals": []}
    if not path.exists():
        return empty
    try:
        snap = json.loads(path.read_text(encoding="utf-8"))
        if snap.get("schema_version") == 2:
            return _apply_provenance(snap)
        deals = snap.get("deals", [])
        return {
            "as_of": snap.get("as_of", ""),
            "watch_count": snap.get("watch_count", 0),
            "price_min": snap.get("price_min", 0),
            "price_max": snap.get("price_max", 0),
            "scanned": snap.get("scanned", len(deals)),
            "shown": snap.get("shown", len(deals)),
            "deals": deals,
        }
    except ValueError:
        return empty


def _targets():
    """The owner's buy watchlist (data/watchlist.csv) for the Targets tab."""
    path = DATA / "watchlist.csv"
    if not path.exists():
        return []
    out = []
    with path.open(newline="", encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            label = (row.get("label") or "").strip()
            if not label:
                continue
            out.append({
                "label": label,
                "query": (row.get("query") or "").strip(),
                "fair_value": _num(row.get("fair_value", "")) or "",
                "alert_below": _num(row.get("alert_below", "")) or "",
                "notes": (row.get("notes") or "").strip(),
                "category": (row.get("category") or "rookies").strip(),
                "sport": (row.get("sport") or "").strip(),
                "price_max": _num(row.get("price_max", "")) or 1000,
            })
    return out


def _grade_bucket(card):
    if card.is_merch():
        return ""
    if card.is_graded() and card.grader and card.grade:
        return f"{card.grader.upper()} {card.grade}"
    return "Raw"


def _corrected_today() -> bool:
    """Did we re-base any price today? The value chart's step is then a data
    correction, not the collection gaining or losing value, and says so."""
    path = DATA / "price_history.csv"
    if not path.exists():
        return False
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    with path.open(newline="", encoding="utf-8") as f:
        return any((r.get("kind") or "").strip().lower() == "correction"
                   and (r.get("date") or "").strip() == today
                   for r in csv.DictReader(f))


def _history(total_value: float, n_cards: int) -> list:
    """Daily value snapshots, carried forward from the previous data.json.

    One entry per day ({d, v, n}); rebuilding on the same day updates that
    day's entry. Feeds the app's value-trend chart. Because data.json is
    committed, the GitHub Actions rebuild carries history forward too.
    """
    try:
        history = json.loads((DOCS / "data.json").read_text(encoding="utf-8")).get("history", [])
    except (OSError, ValueError):
        history = []
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    entry = {"d": today, "v": round(total_value, 2), "n": n_cards}
    if _corrected_today():
        entry["c"] = 1          # re-priced on better data, not a market move
    if history and history[-1].get("d") == today:
        history[-1] = entry
    else:
        history.append(entry)
    return history[-730:]  # keep ~2 years of dailies


# Values Jack raised to the best eBay offer on record, and the day he did it.
# The raise outranks sold prices recorded up to that day; a newer recorded sale
# takes the card back to real sold evidence.
OFFER_RAISED = {"CARD-0029": "2026-12-31"}


def _offer_raise_holds(sku, sales) -> bool:
    raised = OFFER_RAISED.get(sku.upper())
    return bool(raised) and all(str(s.get("d") or "") <= raised for s in (sales or []))


def _owner_sold_value(sales) -> float | None:
    """Median of the owner's most recent 5 tracked sold prices for a card.

    These are REAL sales the owner looked up (eBay sold search / Terapeak /
    130point) and typed in. eBay denies us the sold-comps API, so this is the
    only true sold data in the system — better evidence than any asking median,
    even at n=1. Median of the last 5 so one outlier can't swing the value.
    """
    vals = sorted(_num(s.get("p")) for s in (sales or [])[-5:] if _num(s.get("p")) > 0)
    if not vals:
        return None
    mid = len(vals) // 2
    med = vals[mid] if len(vals) % 2 else (vals[mid - 1] + vals[mid]) / 2
    return round(med, 2)


def _owner_listings():
    """Owner asking prices/status: display-only, never market comps or valuation."""
    path = DATA / "owner_listings.json"
    if not path.exists():
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    if data.get("schema_version") != 1:
        raise ValueError("Unsupported owner listing schema")
    listings = data.get("listings", {})
    event_ids = set()
    for sku, rec in listings.items():
        if not re.fullmatch(r"(?:CARD|MERCH)-[0-9]{4}", sku):
            raise ValueError("Invalid owner listing SKU")
        item_id = rec.get("item_id", "")
        if not re.fullmatch(r"[0-9]{12}", item_id):
            raise ValueError("Invalid eBay item ID")
        if rec.get("url") != "https://www.ebay.com/itm/" + item_id:
            raise ValueError("Owner listing URL must match its eBay item ID")
        if rec.get("currency") != "USD" or _num(rec.get("asking_price")) <= 0:
            raise ValueError("Owner listing requires positive USD asking price")
        if rec.get("status") not in ("listed", "sold_paid", "ended", "cancelled", "refunded"):
            raise ValueError("Unknown owner listing status")
        for event in rec.get("events", []):
            if event.get("type") == "offer_received":
                # Public data: amount and timing only. Never the buyer or an order.
                allowed = {"event_id", "type", "occurred_at", "item_id", "price",
                           "currency", "source", "expires_at", "expires_note"}
                if set(event) - allowed or _num(event.get("price")) <= 0:
                    raise ValueError("Offer events carry amount and timing only")
            key = event.get("event_id")
            if not key or key in event_ids:
                raise ValueError("Missing or duplicate owner listing event")
            event_ids.add(key)
    return listings


def _sale_costs():
    """Recorded outbound selling costs (v68). Real values only; the app
    estimates anything missing and says so."""
    path = DATA / "sale_costs.json"
    if not path.exists():
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    if data.get("schema_version") != 1:
        raise ValueError("Unsupported sale costs schema")
    out = {}
    for sku, rec in data.get("sales", {}).items():
        if not re.fullmatch(r"(?:CARD|MERCH)-[0-9]{4}", sku):
            raise ValueError("Invalid sale costs SKU")
        unknown = set(rec) - {"label", "label_source", "fees", "fees_source"}
        if unknown:
            raise ValueError("Unknown sale costs field: " + ", ".join(sorted(unknown)))
        clean = {}
        for key in ("label", "fees"):
            if key in rec:
                val = rec[key]
                if not isinstance(val, (int, float)) or isinstance(val, bool) or val < 0:
                    raise ValueError(f"{sku} {key} must be a non-negative number")
                if not str(rec.get(key + "_source", "")).strip():
                    raise ValueError(f"{sku} {key} needs a {key}_source")
                clean[key] = round(float(val), 2)
                clean[key + "_source"] = rec[key + "_source"]
        out[sku] = clean
    return out


def build_data(cards) -> dict:
    # App-saved costs fill blank sheet costs BEFORE any money math, so the
    # profit tiles and per-card cost all agree with what the owner entered.
    owner_listings = _owner_listings()
    sale_costs = _sale_costs()
    app_costs, app_sales, app_sold = _my_numbers()
    for c in cards:
        if _num(c.cost) <= 0 and c.sku.upper() in app_costs:
            c.cost = str(app_costs[c.sku.upper()])

    # "I sold this one" from the app retires the item: out of collection value,
    # into revenue. The sheet still wins if it already records a sale.
    for c in cards:
        rec = app_sold.get(c.sku.upper())
        if not rec or c.is_sold():
            continue
        c.sold_price = f"{rec['p']:.2f}"
        c.sold_date = rec.get("d", "")
        c.listed = ""

    # Real sold prices the owner recorded OUTRANK our asking-comp estimate —
    # they are the only actual sold data we have. Applied before any money math
    # so the card, the tiles and the collection total all agree. The sheet's own
    # price stays on the card as `est_price` so the modal can show both.
    owner_sold = _merged_sales(app_sales)
    for c in cards:
        # An explicit sold anchor in the catalog is a reviewed price. Preserve
        # older owner observations as history rather than silently overriding it.
        if c.is_sold() or c.price_basis.strip().lower() == "sold":
            continue
        sales = owner_sold.get(c.sku.upper())
        med = _owner_sold_value(sales)
        if med is None or med <= 0 or _offer_raise_holds(c.sku, sales):
            continue
        c.est_price = c.asking_price          # keep the estimate for reference
        c.est_basis = _price_basis(c)         # ...and where it came from
        c.asking_price = f"{med:.2f}"
        c.price_basis = "sold"                # green SOLD pill, honestly earned

    unsold = [c for c in cards if not c.is_sold()]
    sold = [c for c in cards if c.is_sold()]

    by_sport: dict[str, int] = {}
    sport_value: dict[str, float] = {}
    for c in unsold:
        if c.sport:
            by_sport[c.sport] = by_sport.get(c.sport, 0) + 1
            sport_value[c.sport] = sport_value.get(c.sport, 0.0) + _num(c.asking_price)
    sport_stats = sorted(
        ({"name": k, "count": by_sport[k], "value": round(sport_value.get(k, 0.0), 2)}
         for k in by_sport),
        key=lambda s: -s["value"])

    grades: dict[str, dict] = {}
    for c in unsold:
        b = _grade_bucket(c)
        if not b:
            continue
        g = grades.setdefault(b, {"name": b, "count": 0, "value": 0.0})
        g["count"] += 1
        g["value"] = round(g["value"] + _num(c.asking_price), 2)
    grade_stats = sorted(grades.values(), key=lambda g: -g["value"])

    # Cost of what you still HOLD. It sits beside Est. profit, which is computed
    # over unsold cards only, so counting a sold card's cost here made the two
    # tiles disagree (a sold item's cost belongs to realized profit instead).
    total_cost = _money(unsold, "cost")
    total_value = _money(unsold, "asking_price")   # estimated value of what you still HOLD
    revenue = _money(sold, "sold_price")
    policy = _sale_policy()

    # Realized profit is NET (after fees, label, supplies — same math as the
    # Sales screen) and only over sales whose purchase cost is known; a blank
    # cost used to read as $0 and count the whole sale price as profit.
    sold_costed = [c for c in sold if _num(c.cost) > 0]
    realized_gross = _money(sold_costed, "sold_price") - _money(sold_costed, "cost")
    realized = sum(_net_profit(_num(c.sold_price), _num(c.cost), c.sku, policy,
                               sale_costs.get(c.sku)) or 0 for c in sold_costed)

    # Est. profit: NET if every held card with a known cost sold at its saved
    # value. Only cards with a known cost count (a blank cost is not $0).
    costed = [c for c in unsold if c.asking_price.strip() and _num(c.cost) > 0]
    profit_gross = _money(costed, "asking_price") - _money(costed, "cost")
    profit_known = sum(_net_profit(_num(c.asking_price), _num(c.cost), c.sku, policy) or 0
                       for c in costed)
    # How much of that estimate rests on EST (asking comps, haircut) or ASKING
    # values rather than real sold prices / PSA, by saved value.
    costed_value = _money(costed, "asking_price")
    soft_value = sum(_num(c.asking_price) for c in costed if _price_basis(c) in ("est_sold", "asking"))
    changes = _price_changes()
    series_by_sku = _price_series()
    market_by_sku = _market()
    comps_by_sku, comps_as_of = _comps_snapshot()
    manual_by_sku = _merged_sales(app_sales)

    return {
        "history": _history(total_value, len(unsold)),
        "generated": datetime.now(timezone.utc).strftime("%b %d, %Y · %H:%M UTC"),
        # The version of app.js this build shipped. data.json is fetched
        # network-first, so a phone still running an older cached app.js will
        # see this mismatch and can offer the owner a one-tap update — the
        # recurring "I shipped it but they still see the old build" papercut.
        "app_version": _app_version(),
        "targets": _targets(),
        "radar": _radar_snapshot(),
        "comps_as_of": comps_as_of,   # drives the app's stale-data banner (>8 days)
        "summary": {
            "total_cards": len(cards),
            # Everything descriptive counts what's STILL HELD — a sold item is
            # revenue, not part of the collection, and the app's Collection tab
            # now hides it, so these must agree with what's on screen.
            "merch": sum(1 for c in unsold if c.is_merch()),
            "physical": sum(int(c.quantity) for c in unsold if c.quantity.isdigit()),
            "rookies": sum(1 for c in unsold if c.is_rookie()),
            "autos": sum(1 for c in unsold if c.is_auto()),
            "graded": sum(1 for c in unsold if c.is_graded()),
            "priced": sum(1 for c in unsold if c.asking_price.strip()),
            "total_cost": round(total_cost, 2),
            "total_value": round(total_value, 2),
            "profit": round(profit_known, 2),          # NET, only over cards with a cost
            "profit_gross": round(profit_gross, 2),    # before fees/shipping, for reference
            "profit_soft_share": round(soft_value / costed_value, 4) if costed_value else None,
            "cost_count": len(costed),                 # how many priced cards have cost
            "listed": sum(1 for c in cards if c.is_listed()),
            "sold": len(sold),
            "revenue": round(revenue, 2),
            "realized_profit": round(realized, 2),     # NET, sales with a known cost
            "realized_gross": round(realized_gross, 2),
            "realized_cost_count": len(sold_costed),
            "by_sport": by_sport,
            "sport_stats": sport_stats,
            "grade_stats": grade_stats,
        },
        "cards": [
            {
                "sku": c.sku, "item_type": c.item_type or "Card",
                "is_merch": c.is_merch(), "sport": c.sport, "year": c.year,
                "brand": c.brand, "set": c.set, "player": c.player,
                "card_number": c.card_number, "parallel": c.parallel,
                "insert": c.insert, "team": c.team, "league": c.league,
                "rookie": c.is_rookie(), "auto": c.is_auto(), "graded": c.is_graded(),
                "relic": c.is_relic(), "grader": c.grader, "grade": c.grade,
                "serial_run": c.serial_run, "condition": c.condition,
                "authentication": c.grader if c.is_merch() else "",
                "cost": c.cost, "asking_price": c.asking_price, "notes": c.notes,
                # our asking-comp estimate, kept when a tracked real sale
                # replaced it as the card's value
                "est_price": getattr(c, "est_price", ""),
                "est_basis": getattr(c, "est_basis", ""),
                "basis_note": c.basis_note,
                "reviewed_price": c.price_basis.strip().lower() == "sold" and not hasattr(c, "est_price"),
                "price_basis": _price_basis(c), "image": _image_for(c.sku),
                "line": _line(c), "title": titles.build_title(c), "status": _status(c),
                "listed": c.is_listed(), "sold": c.is_sold(),
                "owner_listing": owner_listings.get(c.sku),
                "sold_price": _num(c.sold_price) if c.is_sold() else "",
                "sold_date": c.sold_date, "cert": _cert_for(c),
                "sale_costs": sale_costs.get(c.sku) if c.is_sold() else None,
                "my_sales": manual_by_sku.get(c.sku.upper(), []),
                # A change chip answers "did the market move?". When the value now
                # comes from sold prices the owner recorded (est_price is set),
                # price_history still tracks the older estimate, so comparing the
                # two would report a change of source as a market move (v51 rule).
                "prev_price": "" if hasattr(c, "est_price") else changes.get(c.sku, {}).get("prev", ""),
                "price_series": series_by_sku.get(c.sku, []),
                "market": market_by_sku.get(c.sku),
                "comps": ({"as_of": comps_as_of,
                           "source": comps_by_sku[c.sku].get("source", "active"),
                           "broad": comps_by_sku[c.sku].get("broad", False),
                           "level": comps_by_sku[c.sku].get("level", ""),
                           "items": comps_by_sku[c.sku].get("items", [])[:5]}
                          if c.sku in comps_by_sku else None),
            }
            for c in cards
        ],
    }


# ── Home Screen widget summary (docs/widget.json) ────────────────────────────
# docs/data.json is ~4 MB, too big for a widget. This is a small read-only view of
# numbers the app already shows. It never carries buyer names or handles, order or
# message details, Gmail IDs, or cost and profit (tests/test_widget.py).
WIDGET_MIN_VALUE = 25
WIDGET_MOVERS = 25
WIDGET_MAX_BYTES = 50_000
OFFER_DEFAULT_HOURS = 48          # selling.js emailOffers: an offer with no stated expiry lasts 48 h


def _iso_day(s):
    try:
        return datetime.strptime(str(s)[:10], "%Y-%m-%d").date()
    except ValueError:
        return None


def _instant(s):
    try:
        return datetime.fromisoformat(str(s))
    except (TypeError, ValueError):
        return None


def _widget_name(c):
    """player + year + set + parallel, e.g. "2023 Prizm Rashee Rice RPA /75"."""
    serial = str(c.get("serial_run") or "").strip()
    if serial and not serial.startswith("/"):
        serial = "/" + serial.split("/")[-1]
    parts = [c.get("year"), c.get("set") or c.get("brand"), c.get("player"), c.get("parallel"), serial]
    return re.sub(r"\s+", " ", " ".join(str(p).strip() for p in parts if str(p or "").strip())).strip()


def _change_since(series, days, tolerance):
    """% change from the series point nearest `days` before the latest one.
    None when there is no earlier point within `tolerance` days, or a correction
    (re-based value, not a market move — the v51 rule) falls inside the window."""
    if len(series) < 2:
        return None
    last = series[-1]
    last_day = _iso_day(last["d"])
    if last_day is None or not last.get("p"):
        return None
    best = None
    for i, pt in enumerate(series[:-1]):
        day = _iso_day(pt["d"])
        if day is None or not pt.get("p"):
            continue
        gap = abs((last_day - day).days - days)
        if gap <= tolerance and (best is None or gap < best[0]):
            best = (gap, i)
    if best is None:
        return None
    base = series[best[1]]
    if any(pt.get("c") for pt in series[best[1] + 1:]):
        return None
    return round((last["p"] / base["p"] - 1) * 100, 1)


def _live_offer(listing, now):
    """selling.js liveOffer: the highest open eBay offer, amount and timing only."""
    if not listing or listing.get("status") != "listed":
        return None
    live = []
    for e in listing.get("events", []):
        if e.get("type") != "offer_received" or _num(e.get("price")) <= 0:
            continue
        at = _instant(e.get("occurred_at"))
        if at is None:
            continue
        stated = _instant(e.get("expires_at")) if e.get("expires_at") else None
        ends = stated or at + timedelta(hours=OFFER_DEFAULT_HOURS)
        if at <= now < ends:
            live.append((_num(e.get("price")), at, e, stated))
    if not live:
        return None
    price, at, e, stated = sorted(live, key=lambda r: (r[0], r[1]), reverse=True)[0]
    return {"price": round(price, 2), "at": e["occurred_at"],
            "expires_at": e.get("expires_at") if stated else None}


def build_widget(data, now=None):
    now = now or datetime.now(timezone.utc)
    cards = data.get("cards", [])
    movers = []
    for c in cards:
        if c.get("sold") or c.get("is_merch"):
            continue
        series = c.get("price_series") or []
        if not series or _num(series[-1].get("p")) < WIDGET_MIN_VALUE:
            continue
        # The value now comes from recorded sales while the series tracks the older
        # estimate: comparing them would report a change of source as a move (v51).
        same_source = c.get("est_price") in ("", None)
        last = series[-1]
        movers.append({
            "sku": c["sku"], "name": _widget_name(c), "value": round(_num(last["p"]), 2),
            "chg7": _change_since(series, 7, 3) if same_source else None,
            "chg30": _change_since(series, 30, 10) if same_source else None,
            "basis": last.get("b") or c.get("price_basis") or None, "as_of": last["d"]})
    size = lambda m: max(abs(m["chg7"] or 0), abs(m["chg30"] or 0))
    movers.sort(key=lambda m: (m["chg7"] is None and m["chg30"] is None, -size(m), -m["value"]))

    listed = []
    for c in cards:
        o = c.get("owner_listing") or {}
        if not c.get("listed") or o.get("status") != "listed":
            continue
        starts = sorted(e["occurred_at"] for e in o.get("events", []) if e.get("type") == "listed" and e.get("occurred_at"))
        listed.append({"sku": c["sku"], "name": _widget_name(c), "ask": round(_num(o.get("asking_price")), 2),
                       "item_id": o.get("item_id"), "listed_at": starts[0] if starts else None,
                       "offer": _live_offer(o, now)})
    listed.sort(key=lambda r: (r["offer"] is None, -r["ask"]))

    sold_days = sorted(c["sold_date"] for c in cards if c.get("sold") and _iso_day(c.get("sold_date")))
    summary = data.get("summary", {})
    return {"schema": 1, "as_of": now.astimezone(timezone.utc).isoformat(timespec="seconds"),
            "min_value": WIDGET_MIN_VALUE, "movers": movers[:WIDGET_MOVERS], "listed": listed,
            "sold": {"total": summary.get("revenue"), "count": summary.get("sold"),
                     "since": sold_days[0] if sold_days else None}}


WIDGET_FORBIDDEN = re.compile(r"buyer|handle|username|order|message|gmail|thread|email|cost|profit|paid|fee|shipping|label|note|source", re.I)


def check_widget(widget):
    """Publication gate for docs/widget.json: size and no private fields."""
    text = json.dumps(widget, ensure_ascii=False)
    if len(text.encode("utf-8")) > WIDGET_MAX_BYTES:
        raise ValueError("widget.json is over 50 KB")

    def walk(v, path):
        if isinstance(v, dict):
            for k, inner in v.items():
                if WIDGET_FORBIDDEN.search(k):
                    raise ValueError(f"widget.json has a private field: {path}.{k}")
                walk(inner, f"{path}.{k}")
        elif isinstance(v, list):
            for inner in v:
                walk(inner, path)
    walk(widget, "$")
    return widget


def main() -> int:
    try:
        cards = catalog.load()
    except FileNotFoundError as e:
        print(e)
        return 1

    data = build_data(cards)
    DOCS.mkdir(exist_ok=True)
    (DOCS / "data.json").write_text(json.dumps(data, indent=2), encoding="utf-8")
    print(f"Wrote {DOCS/'data.json'} ({data['summary']['total_cards']} cards)")
    widget = check_widget(build_widget(data))
    (DOCS / "widget.json").write_text(json.dumps(widget, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {DOCS/'widget.json'} ({len(widget['movers'])} movers, {len(widget['listed'])} listed)")

    # Self-contained preview: inline the same CSS + JS + data into one file.
    # v64: one stylesheet (vault.css) and three scripts, in index.html order.
    css = (DOCS / "vault.css").read_text(encoding="utf-8") if (DOCS / "vault.css").exists() else ""
    scripts = [DOCS / "selling.js", DOCS / "charts.js", DOCS / "buying.js", DOCS / "movement.js", DOCS / "app.js"]
    appjs = "\n".join(f.read_text(encoding="utf-8") for f in scripts) if all(f.exists() for f in scripts) else ""
    if css and appjs:
        # A <title> makes the file publishable as an Artifact (a hosted page the
        # owner can actually open — raw HTML files preview without running JS).
        preview = (
            # charset FIRST and within the first 1024 bytes: without it the
            # browser sniffs windows-1252 and every emoji, curly quote and
            # em-dash in the app renders as mojibake (the tab icons, the ✓/⚠
            # trust notes, "What it's going for"). index.html carries both tags.
            '<meta charset="utf-8">\n'
            "<title>Card Vault</title>\n"
            # Without this the preview lays out at desktop width (~980px) in a
            # phone-sized window, so any width check run against it is
            # meaningless — it reported a 7px overflow that the real
            # docs/index.html does not have. index.html carries the same tag.
            '<meta name="viewport" content="width=device-width, initial-scale=1, '
            'viewport-fit=cover">\n'
            # Same type as the live app (Google Fonts is the one allowed
            # external stylesheet in the hosted preview).
            '<link rel="preconnect" href="https://fonts.googleapis.com">\n'
            '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
            '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Big+Shoulders:'
            'opsz,wght@10..72,600..900&family=Manrope:wght@400..800&display=swap">\n'
            "<style>\n" + css + "\n</style>\n<div id=\"root\"></div>\n"
            "<script>window.__CARD_DATA__=" + json.dumps(data) + ";\n" + appjs + "\n</script>"
        )
        OUTPUT.mkdir(exist_ok=True)
        (OUTPUT / "preview.html").write_text(preview, encoding="utf-8")
        print(f"Wrote {OUTPUT/'preview.html'} (self-contained preview)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())


