"""Saved-value backtest (lab measurement, read-only).
Replays data/price_history.csv: for each card, back-to-back windows of N days,
"sell at the start" vs "hold N days", both net of the docs/selling.js cost math.
These are saved values (estimates), never sale prices, and they are not paper
grades: the paper log in lab/paper_log.py stays separate and append-only.
A window is skipped when a re-pricing (kind=correction) falls inside it, when no
saved value was recorded near its end, or when the card sold before it ended."""
import datetime as dt
from paper_log import sell_net, MIN_SHOWN

NEAR = 10  # days: the end value must be recorded this close to the window end

def _series(history):
    out = {}
    for r in history:
        try: p = float(r["price"])
        except (TypeError, ValueError, KeyError): continue
        if p <= 0: continue
        out.setdefault(r["sku"], {}).setdefault(r["date"], []).append((r.get("kind") or "market", p, (r.get("basis") or "unknown").strip() or "unknown"))
    return out

def windows(history, sold_dates, policy, horizon):
    rows, skipped = [], {"repriced": 0, "no_end_value": 0, "sold": 0}
    for sku, by_day in sorted(_series(history).items()):
        days = sorted(by_day)
        market = [(dt.date.fromisoformat(d), [(p, b) for k, p, b in by_day[d] if k != "correction"]) for d in days]
        basis = {d: ps[-1][1] for d, ps in market if ps}
        market = [(d, ps[-1][0]) for d, ps in market if ps]
        fixes = [dt.date.fromisoformat(d) for d in days if any(k == "correction" for k, _, _ in by_day[d])]
        sold = sold_dates.get(sku)
        sold = dt.date.fromisoformat(sold) if sold else None
        i = 0
        while i < len(market):
            d0, v0 = market[i]
            end = d0 + dt.timedelta(days=horizon)
            if d0 in fixes:  # the start value was replaced that same day
                i += 1; continue
            later = [(j, d, v) for j, (d, v) in enumerate(market) if d0 < d <= end]
            if not later or (end - later[-1][1]).days > NEAR:
                if market[-1][0] < end: break  # history has not reached this window's end yet
                skipped["no_end_value"] += 1
                i = later[-1][0] if later else i + 1
                continue
            j, d1, v1 = later[-1]
            if sold and sold <= end: skipped["sold"] += 1; break
            if any(d0 < f <= end for f in fixes): skipped["repriced"] += 1; i = j; continue
            a, b = sell_net(v0, sku, policy), sell_net(v1, sku, policy)
            rows.append({"sku": sku, "from": d0.isoformat(), "to": d1.isoformat(), "start": v0, "end": v1, "basis": basis[d0],
                         "sell_net": a, "hold_net": b, "result": "hold" if b > a else "sell" if b < a else "same"})
            i = j
    return rows, skipped

def summary(history, sold_dates, policy, horizon):
    rows, skipped = windows(history, sold_dates, policy, horizon)
    n = lambda k: sum(r["result"] == k for r in rows)
    moved = [r for r in rows if r["result"] != "same"]
    diff = sorted(round(r["hold_net"] - r["sell_net"], 2) for r in rows)
    out = {"horizon": horizon, "windows": len(rows), "cards": len({r["sku"] for r in rows}),
           "hold": n("hold"), "sell": n("sell"), "same": n("same"), "skipped": skipped,
           "from": min((r["from"] for r in rows), default=None), "to": max((r["to"] for r in rows), default=None),
           "shown": len(rows) >= MIN_SHOWN}
    # Split by the price basis at the window start, so "no change" is explained, not guessed.
    out["by_basis"] = {b: {"windows": len(g), **{k: sum(r["result"] == k for r in g) for k in ("hold", "sell", "same")}}
                       for b in sorted({r["basis"] for r in rows}) for g in [[r for r in rows if r["basis"] == b]]}
    if out["shown"]:
        out["median_change"] = diff[len(diff) // 2] if len(diff) % 2 else round((diff[len(diff) // 2 - 1] + diff[len(diff) // 2]) / 2, 2)
        out["label"] = f"hold ahead {out['hold']}, sell ahead {out['sell']}, no change {out['same']}"
        out["hold_share_of_moved"] = round(out["hold"] / len(moved), 3) if moved else None
    else:
        out["label"] = f"not shown yet ({len(rows)})"
    return out
