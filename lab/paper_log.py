"""Paper sell-or-hold log (lab). Append-only snapshots of unsold cards.
Usage: python3 lab/paper_log.py [YYYY-MM-DD]  (date defaults to today in New York, the owner's day)
Writes lab/paper-log.json and docs/lab.json. Never touches data/ files."""
import csv, json, sys, datetime as dt
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
ROOT = Path(__file__).resolve().parent.parent
LOG = ROOT / "lab" / "paper-log.json"
MIN_SHOWN = 30

def sell_net(value, sku, p):
    """Net of selling costs; mirrors docs/selling.js saleBreakdown (estimates)."""
    rate = 0.136 if sku.startswith("MERCH-") else p["fee_rate"]
    base = value * (1 + p["resale_buyer_tax_rate"])
    fees = round(min(base, p.get("fee_threshold") or 7500) * rate + p["per_order_fee"], 2)
    label = p["outbound_shipping_premium"] if value > 500 else p["outbound_shipping"]
    return round(value - fees - label - p["supplies"], 2)

def load_log():
    return json.loads(LOG.read_text()) if LOG.exists() else {"schema": 1, "entries": []}

def snapshot(log, cards, today):
    have = {e["sku"] for e in log["entries"]}
    added = 0
    for c in cards:
        if c.get("sold") or c["sku"] in have: continue
        try: v = float(c.get("asking_price"))
        except (TypeError, ValueError): continue
        if v <= 0: continue
        ol = c.get("owner_listing") or {}
        ask = ol.get("asking_price") if c.get("listed") else None
        log["entries"].append({"sku": c["sku"], "date": today, "value": v, "ask": ask})
        added += 1
    return added

def grade(log, history, policy, today, sales=None):
    """One grade per horizon, never redone. When the card actually sold on or before
    the horizon day (and after the snapshot), the grade uses the real sale price."""
    t = dt.date.fromisoformat(today)
    sales = sales or {}
    for e in log["entries"]:
        d0 = dt.date.fromisoformat(e["date"])
        for n in (30, 90):
            key = f"g{n}"
            if key in e or (t - d0).days < n: continue
            day = (d0 + dt.timedelta(days=n)).isoformat()
            sale = sales.get(e["sku"])
            actual = bool(sale and e["date"] <= sale[0] <= day)
            later = sale[1] if actual else value_at_rows(history, e["sku"], day, e["value"])
            now, then = sell_net(e["value"], e["sku"], policy), sell_net(later, e["sku"], policy)
            e[key] = {"later": later, "sell_net": now, "hold_net": then,
                      "hold_wins": then > now, "graded_on": today}
            if actual: e[key].update({"actual_sale": True, "sold_date": sale[0]})

def value_at_rows(rows, sku, day, fallback):
    sel = [r for r in rows if r["sku"] == sku and r["date"] <= day and r.get("kind") != "correction"]
    if not sel: return fallback
    return float(max(sel, key=lambda r: r["date"])["price"])

def basis_at(history, sku, day):
    """How the saved value was set on `day`: the basis of the newest price-history row on or
    before it (re-pricing rows ignored, the day's last row wins). Read at report time, never
    stored, so the append-only log is untouched."""
    best = None
    for r in history:
        if r["sku"] == sku and r["date"] <= day and r.get("kind") != "correction":
            if best is None or r["date"] >= best["date"]: best = r
    return ((best or {}).get("basis") or "").strip() or "unknown"

def snapshot_basis(log, history):
    """Count of snapshots by how the value was set on the snapshot day. Counts only."""
    out = {}
    for e in log["entries"]:
        b = basis_at(history, e["sku"], e["date"])
        out[b] = out.get(b, 0) + 1
    return dict(sorted(out.items()))

def record(log, history=None):
    out = {}
    for n in (30, 90):
        g = [e[f"g{n}"] for e in log["entries"] if f"g{n}" in e]
        w = sum(x["hold_wins"] for x in g)
        # A grade whose value did not move is neither a hold win nor a sell win.
        same = sum(1 for x in g if "hold_net" in x and x["hold_net"] == x.get("sell_net"))
        out[str(n)] = {"graded": len(g), "actual_sales": sum(1 for x in g if x.get("actual_sale")), "hold_wins": w, "sell_wins": len(g) - w - same, "same": same,
                       "shown": len(g) >= MIN_SHOWN,
                       "label": (f"{w} hold / {len(g)-w-same} sell" + (f" / {same} no change" if same else ""))
                                if len(g) >= MIN_SHOWN else f"not shown yet ({len(g)})"}
        if history is not None:
            # Same split as the backtest, so a "no change" grade is explained, not guessed.
            by = {}
            for e in log["entries"]:
                x = e.get(f"g{n}")
                if not x: continue
                b = by.setdefault(basis_at(history, e["sku"], e["date"]), {"graded": 0, "hold": 0, "sell": 0, "same": 0})
                b["graded"] += 1
                b["same" if x.get("hold_net") == x.get("sell_net") else "hold" if x["hold_wins"] else "sell"] += 1
            out[str(n)]["by_basis"] = dict(sorted(by.items()))
    return out

ASK_GAP = 0.20

def ask_flags(cards):
    """Listed, unsold cards whose owner ask sits 20%+ above or below the saved value.
    Display only: never changes an ask, value or listing."""
    listed, flagged = 0, []
    for c in cards:
        if c.get("sold") or not c.get("listed"): continue
        try:
            v = float(c.get("asking_price")); a = float((c.get("owner_listing") or {}).get("asking_price"))
        except (TypeError, ValueError): continue
        if v <= 0 or a <= 0: continue
        listed += 1
        gap = (a - v) / v
        if abs(gap) >= ASK_GAP:
            flagged.append({"sku": c["sku"], "player": c.get("player") or "", "value": v, "ask": a,
                            "pct": round(gap * 100, 1), "side": "above" if gap > 0 else "below"})
    flagged.sort(key=lambda f: -abs(f["pct"]))
    return {"listed": listed, "flagged": flagged}

def ask_count(cards):
    """Counts for the public lab page, to cross-check the nightly score row. The cards
    themselves are listed in the app (Sell, On eBay, "20%+ off"), never on a second page."""
    r = ask_flags(cards)
    return {"listed": r["listed"], "flagged": len(r["flagged"])}

def backtests(history, cards, policy):
    """Read-only replay of saved-value history; separate from the paper grades."""
    import backtest
    sold = {c["sku"]: c.get("sold_date") for c in cards if c.get("sold") and c.get("sold_date")}
    return {str(n): backtest.summary(history, sold, policy, n) for n in (30, 90)}

def freshness(history, cards, day):
    """How old the saved values are, from main's price history (read-only). Counts and dates
    only. A value is stale when its newest row is more than 30 days before `day` (the nightly
    score row's rule); `first_stale_on` is the first day that happens if no new check lands."""
    held = {c["sku"] for c in cards if not c.get("sold")}
    last = {}
    for r in history:
        if r["sku"] in held and r["date"] > last.get(r["sku"], ""): last[r["sku"]] = r["date"]
    d = dt.date.fromisoformat
    out = {"cards": len(held), "undated": len(held) - len(last), "stale_now": 0,
           "newest_check": None, "days_since": None, "weekly_checks_missed": 0,
           "first_stale_on": None, "stale_that_day": 0}
    if not last: return out
    out["stale_now"] = sum(1 for v in last.values() if (d(day) - d(v)).days > 30)
    newest = max(last.values())
    since = (d(day) - d(newest)).days
    fresh = [v for v in last.values() if (d(day) - d(v)).days <= 30]
    out.update({"newest_check": newest, "days_since": since, "weekly_checks_missed": max(0, (since - 1) // 7)})
    if fresh:
        first = min(fresh)
        out.update({"first_stale_on": (d(first) + dt.timedelta(days=31)).isoformat(),
                    "stale_that_day": sum(1 for v in fresh if v == first)})
    return out

def owner_day(now=None):
    """The owner's calendar day. A 10 PM New York run is still today, not tomorrow (UTC)."""
    from zoneinfo import ZoneInfo
    now = now or dt.datetime.now(dt.timezone.utc)
    return now.astimezone(ZoneInfo("America/New_York")).date().isoformat()

def main(today=None, day=None):
    today = today or owner_day()
    data = json.loads((ROOT / "docs" / "data.json").read_text())
    policy = data["radar"]["policy"]
    history = list(csv.DictReader(open(ROOT / "data" / "price_history.csv")))
    import sold_check
    fx = sold_check.from_main(data["cards"], history)
    log = load_log()
    added = snapshot(log, data["cards"], today)
    grade(log, history, policy, today, sold_check.sales_by_sku(fx))
    LOG.write_text(json.dumps(log, indent=1) + "\n")
    (ROOT / "docs" / "lab.json").write_text(json.dumps(
        {"as_of": today, "snapshots": len(log["entries"]), "snapshot_basis": snapshot_basis(log, history),
         "record": record(log, history),
         "asks": ask_count(data["cards"]), "backtest": backtests(history, data["cards"], policy),
         "sold_check": sold_check.summary(fx),
         "freshness": freshness(history, data["cards"], day or owner_day())}, indent=1) + "\n")
    return added, log

if __name__ == "__main__":
    a, l = main(sys.argv[1] if len(sys.argv) > 1 else None)
    print("added", a, "total", len(l["entries"]), record(l))
