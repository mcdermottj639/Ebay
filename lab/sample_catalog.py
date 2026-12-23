"""Made-up catalog for the Card Vault test copy and the lab's own browser checks.
Nothing here is a real card, listing, price, offer or sale, and nothing is read from data/.

Usage: python3 lab/sample_catalog.py [YYYY-MM-DD] [output.json]
The date (default: today, New York) becomes the newest price date, so the sample is never
stale on the day it is built. The output has the shape of docs/data.json: put it in
window.__CARD_DATA__ before the app starts.

Why it exists: the first test copy gave every card the same 0.85 -> 1.00 price path, so all
of them read +17.6% and a falling card could not be checked. Here the paths differ on purpose:
big and small rises and falls, no change, a re-pricing, a new price source, a brand-new card
and one with no value."""
import datetime as dt
import json
import re
import sys
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "output" / "sample-catalog.json"      # output/ is git-ignored
WEEKS = 14          # 13 weeks of dated values: enough for 1W, 1M and 3M

POLICY = {"version": 1, "purpose": "LAB sample policy", "fee_rate": 0.13, "fee_threshold": 7500,
          "fee_rate_above": 0.03, "per_order_fee": 0.4, "purchase_tax_rate": 0.06, "resale_buyer_tax_rate": 0.0,
          "promotion_reserve_rate": 0.02, "outbound_shipping": 5, "outbound_shipping_premium": 10, "supplies": 1,
          "contingency_rate": 0.05, "contingency_min": 2, "labor_hours": 0.25, "hourly_value": 20,
          "annual_capital_hurdle": 0.08, "default_hold_days": 60, "default_max_all_in": 100,
          "exception_max_all_in": 200, "research_max_price": 300, "min_primary_sales": 3, "sales_window_days": 90,
          "freshest_sale_days": 30, "listing_max_age_hours": 24,
          "hold_tiers": [{"through_days": 30, "profit": 75, "roi": 0.25}, {"through_days": 90, "profit": 100, "roi": 0.3},
                         {"through_days": 120, "profit": 150, "roi": 0.35}]}

# path: weekly values, oldest first, read back from the newest week. A short list repeats its
# first value further back. None = no dated value that week.
# ask: made-up eBay ask. offers: (amount, hours ago). photo: draw a placeholder slab.
CARDS = [
    dict(n=1, player="Sample Quarterback", sport="Football", league="NFL", value=120, cost=80, path=[96, 100, 104, 104, 112, 120], ask=150, listed=27, offers=[(98, 30 * 24), (126, 5)], rookie=True, photo="#7a4b12", shows="up $20"),
    dict(n=2, player="Demo Receiver", sport="Football", league="NFL", value=80, cost=60, path=[104, 98, 92, 92, 86, 80], ask=60, listed=28, offers=[(52, 9 * 24)], rookie=True, photo="#1f4d3a", shows="down $24"),
    dict(n=3, player="Test Guard", sport="Basketball", league="NBA", value=200, cost=150, path=[206, 205, 204, 203, 202, 200], ask=210, listed=29, offers=[], graded="9", photo="#3a2a6a", shows="down $6, too small to be a mover"),
    dict(n=4, player="Example Center", sport="Basketball", league="NBA", value=45, cost=30, path=[45], ask=55, listed=30, offers=[(47, 20 * 24)], graded="10", photo="#7a1f2b", shows="no change"),
    dict(n=5, player="Mock Pitcher", sport="Baseball", league="MLB", value=300, cost=340, path=[380, 372, 360, 340, 318, 300], ask=390, listed=31, offers=[(255, 12 * 24)], auto=True, serial="99", photo="#12466b", shows="down $80, below cost"),
    dict(n=6, player="Fixture Shortstop", sport="Baseball", league="MLB", value=60, cost=40, path=[90, 90, 90, 60, 60, 60], fix=2, ask=47, listed=32, offers=[], shows="re-priced 2 weeks ago, so not a fall"),
    dict(n=7, player="Placeholder Winger", sport="Hockey", league="NHL", value=90, cost=70, path=[86, 84, 85, 87, 88, 90], ask=95, listed=33, offers=[(91, 60)], shows="up $4"),
    dict(n=8, player="Sample Goalie", sport="Hockey", league="NHL", value=150, cost=100, path=[140, 140, 140, 150, 150, 150], source=2, graded="9", shows="new price source, so no change shown"),
    dict(n=9, player="Demo Striker", sport="Soccer", league="Demo League", value=35, cost=None, path=[None, None, None, None, None, 35], shows="new card, cost unknown"),
    dict(n=10, player="Example Keeper", sport="Soccer", league="Demo League", value=500, cost=350, path=[430, 445, 455, 470, 485, 500], auto=True, serial="25", shows="up $70"),
    dict(n=11, player="Test Rookie", sport="Basketball", league="NBA", value=None, cost=50, path=[None], rookie=True, shows="no saved value"),
    dict(n=12, player="Sample Forward", sport="Basketball", league="NBA", value=110, cost=90, path=[95, 100, 104, 110, 110, 110], sold=(121, 15), graded="9", label=5.25, shows="sold at a profit"),
    dict(n=13, player="Demo Linebacker", sport="Football", league="NFL", value=65, cost=88, path=[80, 78, 72, 65, 65, 65], sold=(72, 15), shows="sold at a loss"),
    dict(n=14, player="Mock Catcher", sport="Baseball", league="MLB", value=40, cost=None, path=[40], sold=(44, 15), shows="sold, cost unknown"),
]


def _money(v):
    return "" if v is None else f"{v:.2f}".rstrip("0").rstrip(".")


def _photo(color, n, player):
    """A drawn placeholder slab, so the display case, zoom and photo filters can be tried."""
    svg = ("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 500'><rect width='300' height='500' rx='16' fill='#d9d9d9'/>"
           "<rect x='14' y='14' width='272' height='70' rx='6' fill='#f7f7f2' stroke='#b33' stroke-width='4'/>"
           f"<text x='150' y='58' font-family='sans-serif' font-size='24' font-weight='700' text-anchor='middle'>SAMPLE {n}</text>"
           f"<rect x='26' y='104' width='248' height='372' rx='8' fill='{color}'/><circle cx='150' cy='240' r='62' fill='#fff' fill-opacity='.25'/>"
           "<rect x='74' y='316' width='152' height='92' rx='40' fill='#fff' fill-opacity='.25'/>"
           f"<text x='150' y='452' font-family='sans-serif' font-size='21' fill='#fff' text-anchor='middle'>{player}</text></svg>")
    return "data:image/svg+xml," + svg.replace("%", "%25").replace("#", "%23").replace("<", "%3C").replace(">", "%3E").replace('"', "'").replace(" ", "%20")


def _series(card, today):
    """Weekly dated values. `fix` = weeks ago of a re-pricing; `source` = weeks ago of a new price source."""
    path, out = card["path"], []
    full = [path[0]] * (WEEKS - len(path)) + list(path)
    if None in path: full = [None] * (WEEKS - len(path)) + list(path)
    for i, price in enumerate(full):
        ago = WEEKS - 1 - i
        if price is None: continue
        if card.get("sold") and ago * 7 <= card["sold"][1]: continue       # nothing is re-valued after its sale
        point = {"d": (today - dt.timedelta(days=7 * ago)).isoformat(), "p": float(price),
                 "b": "asking" if card.get("source") is not None and ago > card["source"] else "est_sold",
                 "applied": not out or out[-1]["p"] != float(price)}
        if card.get("fix") == ago: point["c"] = 1
        out.append(point)
    return out


def _card(card, today, now):
    n, sku, listed = card["n"], f"DEMO-{card['n']:04d}", card.get("listed")
    stamp = lambda hours: (now - dt.timedelta(hours=hours)).isoformat(timespec="seconds")
    series, sold = _series(card, today), card.get("sold")
    events = []
    if listed is not None:
        events.append({"event_id": f"lab-listed-{n}", "type": "listed", "occurred_at": stamp(listed * 24), "item_id": f"LAB-{n}",
                       "price": card["ask"], "currency": "USD", "source": "LAB sample"})
        events += [{"event_id": f"lab-offer-{n}-{i}", "type": "offer_received", "occurred_at": stamp(hours), "item_id": f"LAB-{n}",
                    "price": amount, "currency": "USD", "source": "LAB sample"} for i, (amount, hours) in enumerate(card["offers"])]
    grade = card.get("graded", "")
    value = _money(card["value"])
    return {
        "sku": sku, "item_type": "Card", "is_merch": False, "sport": card["sport"], "year": "2025", "brand": "LAB Demo",
        "set": "Sample Series", "player": card["player"], "card_number": str(100 + n), "parallel": "", "insert": "",
        "team": f"Demo City {card['sport']}", "league": card["league"], "rookie": bool(card.get("rookie")),
        "auto": bool(card.get("auto")), "graded": bool(grade), "relic": False, "grader": "LAB" if grade else "", "grade": grade,
        "serial_run": card.get("serial", ""), "condition": "Sample", "authentication": "", "cost": _money(card["cost"]),
        "asking_price": value, "notes": f"LAB sample item, not a real card. Shows: {card['shows']}.", "est_price": "", "est_basis": "",
        "basis_note": "LAB sample value", "reviewed_price": False, "price_basis": "est_sold",
        "image": _photo(card["photo"], n, card["player"]) if card.get("photo") else "",
        "line": f"2025 LAB Demo · Sample Series · #{100 + n}", "title": f"LAB sample · {card['player']}",
        "status": "sold" if sold else "listed" if listed is not None else "priced" if value else "catalogued",
        "listed": listed is not None, "sold": bool(sold),
        "owner_listing": {"item_id": f"LAB-{n}", "url": "", "asking_price": card["ask"], "currency": "USD", "status": "listed",
                          "confirmed_at": (today - dt.timedelta(days=1)).isoformat(), "best_offer": True,
                          "best_offer_source": "LAB sample", "events": events, "sold_price": None, "sold_date": "",
                          "cost": card["cost"], "cost_source": "LAB sample", "fees": None, "outbound_shipping": None,
                          "net_profit": None} if listed is not None else None,
        "sold_price": sold[0] if sold else "", "sold_date": (today - dt.timedelta(days=sold[1])).isoformat() if sold else "",
        "cert": "", "sale_costs": {"label": card["label"]} if card.get("label") else None, "my_sales": [],
        "prev_price": series[-2]["p"] if len(series) > 1 else "", "price_series": series,
        "market": {"median": card["value"], "count": 5} if card["value"] else None,
        "comps": {"as_of": today.isoformat(), "source": "LAB sample", "broad": False, "level": "exact",
                  "items": [{"t": f"LAB sample comp {i + 1}", "p": round(card["value"] * k, 2), "u": ""} for i, k in enumerate((.92, .97, 1.04))]}
        if card["value"] else None,
    }


def _net(price, cost, label=None):
    ship = label if label is not None else POLICY["outbound_shipping_premium" if price > 500 else "outbound_shipping"]
    return price - price * POLICY["fee_rate"] - POLICY["per_order_fee"] - ship - POLICY["supplies"] - cost


def _summary(cards):
    num = lambda v: float(v) if str(v or "").strip() else 0.0
    held, sold = [c for c in cards if not c["sold"]], [c for c in cards if c["sold"]]
    costed = [c for c in held if num(c["cost"]) and num(c["asking_price"])]
    sold_costed = [c for c in sold if num(c["cost"])]
    def stats(key):
        names = dict.fromkeys(key(c) for c in held)
        rows = [{"name": k, "count": sum(key(c) == k for c in held), "value": round(sum(num(c["asking_price"]) for c in held if key(c) == k), 2)} for k in names]
        return sorted(rows, key=lambda r: -r["value"])
    sports = stats(lambda c: c["sport"])
    return {"total_cards": len(cards), "merch": 0, "physical": len(held), "rookies": sum(c["rookie"] for c in held),
            "autos": sum(c["auto"] for c in held), "graded": sum(c["graded"] for c in held), "priced": sum(bool(c["asking_price"]) for c in held),
            "total_cost": round(sum(num(c["cost"]) for c in held), 2), "total_value": round(sum(num(c["asking_price"]) for c in held), 2),
            "profit": round(sum(_net(num(c["asking_price"]), num(c["cost"])) for c in costed), 2),
            "profit_gross": round(sum(num(c["asking_price"]) - num(c["cost"]) for c in costed), 2), "profit_soft_share": 1.0,
            "cost_count": len(costed), "listed": sum(c["listed"] for c in held), "sold": len(sold),
            "revenue": round(sum(num(c["sold_price"]) for c in sold), 2),
            "realized_profit": round(sum(_net(num(c["sold_price"]), num(c["cost"]), (c["sale_costs"] or {}).get("label")) for c in sold_costed), 2),
            "realized_gross": round(sum(num(c["sold_price"]) - num(c["cost"]) for c in sold_costed), 2), "realized_cost_count": len(sold_costed),
            "by_sport": {r["name"]: r["count"] for r in sports}, "sport_stats": sports,
            "grade_stats": stats(lambda c: f"{c['grader']} {c['grade']}" if c["graded"] else "Raw")}


def _history(cards):
    """Total saved value of the held sample cards on each weekly date."""
    held = [c for c in cards if not c["sold"]]
    days = sorted({p["d"] for c in held for p in c["price_series"]})
    out = []
    for d in days:
        seen = [[p for p in c["price_series"] if p["d"] <= d] for c in held]
        entry = {"d": d, "v": round(sum(s[-1]["p"] for s in seen if s), 2), "n": sum(bool(s) for s in seen)}
        if any(p.get("c") and p["d"] == d for c in held for p in c["price_series"]): entry["c"] = 1
        out.append(entry)
    return out


def build(day=None, now=None):
    zone = ZoneInfo("America/New_York")
    now = now or dt.datetime.now(zone)
    today = dt.date.fromisoformat(day) if day else now.date()
    if day: now = dt.datetime(today.year, today.month, today.day, 9, 0, tzinfo=zone)
    cards = [_card(c, today, now) for c in CARDS]
    utc = now.astimezone(dt.timezone.utc)
    version = re.search(r'APP_VERSION = "([^"]+)"', (ROOT / "docs" / "app.js").read_text(encoding="utf-8")).group(1)
    checked = utc.isoformat(timespec="seconds")
    return {
        "history": _history(cards),
        "generated": utc.strftime("%b %d, %Y · %H:%M UTC"),       # the same text the real build writes
        "app_version": version,
        "targets": [{"label": f"LAB sample target {i}", "query": f"lab sample query {i}", "fair_value": str(50 * i), "alert_below": str(40 * i),
                     "notes": "LAB sample", "category": "Card", "sport": s, "price_max": 60.0 * i} for i, s in enumerate(("Basketball", "Baseball", "Hockey"), 1)],
        # Version 2 is what the real file carries. Version 1 opens the retired Buy page.
        "radar": {"schema_version": 2, "as_of": checked, "watch_count": 3, "scanned": 0, "shown": 0, "deals": [], "candidates": [],
                  "coverage": {"mode": "lab-sample", "notes": "LAB sample: no market research in this copy.", "researched_at": checked, "queries_run": [],
                               "api_queries": 0, "api_errors": [], "complete_market_coverage": False,
                               "api_access": {"production_configured": False, "credentials_present": False, "browse": "off", "sold_history": "off",
                                              "checked_at": checked, "note": "LAB sample"}, "run_log": []},
                  "policy": POLICY, "diagnostics": {k: 0 for k in ("psa10_observations", "qualified_grade_exceptions", "outside_grade_focus",
                                                                  "sales_supported", "missing_sales_evidence", "condition_review_needed",
                                                                  "priced_scenarios", "profit_screen_pass")},
                  "price_min": 0, "price_max": 300, "summary": {"qualified": 0, "research": 0, "pass": 0, "excluded": 0}},
        "comps_as_of": today.isoformat(),
        "summary": _summary(cards), "cards": cards, "lab_sample": True,
    }


if __name__ == "__main__":
    data = build(sys.argv[1] if len(sys.argv) > 1 else None)
    out = Path(sys.argv[2]) if len(sys.argv) > 2 else OUT
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"wrote {out}: {len(data['cards'])} made-up items, prices to {data['comps_as_of']}")
