"""Saved value versus the actual sale (lab measurement, read-only).
Reads main's own files when it runs: the sold cards in docs/data.json and the dated
saved values in data/price_history.csv. It keeps no copy of any sale, and what it
returns for publishing is counts only: never a card, a price or a total.
The saved value beside a sale is an estimate. eBay fees are not on record, so nothing
here claims what was kept after fees. Never writes to data/."""
NEAR = 0.10  # within 10% either way counts as "close"

def _num(x):
    try: v = float(str(x).replace("$", "").replace(",", ""))
    except (TypeError, ValueError): return None
    return v if v > 0 else None

def from_main(cards, history):
    """One entry per sold card, with the last saved value dated before its sale (or None)."""
    out = []
    for c in cards or []:
        day = c.get("sold_date") or ""
        if not c.get("sold"): continue
        before = [r for r in history or [] if r.get("sku") == c["sku"] and day and r.get("date", "") < day and _num(r.get("price")) is not None]
        last = max(before, key=lambda r: r["date"]) if before else None
        out.append({"sku": c["sku"], "sold_date": day, "sale_price": _num(c.get("sold_price")),
                    "value_before": _num(last["price"]) if last else None})
    return {"entries": out}

def sales_by_sku(fx):
    """sku -> (sold_date, sale_price), valid rows only; the earliest sale wins."""
    out = {}
    for e in (fx or {}).get("entries", []):
        p, d = _num(e.get("sale_price")), e.get("sold_date")
        if p is None or not d: continue
        if e["sku"] not in out or d < out[e["sku"]][0]: out[e["sku"]] = (d, p)
    return out

def summary(fx):
    """Counts only. This is the part that goes to the public lab page."""
    n = {"above": 0, "close": 0, "below": 0}
    sales = unknown = 0
    for e in (fx or {}).get("entries", []):
        sale, v = _num(e.get("sale_price")), _num(e.get("value_before"))
        if sale is None: continue
        sales += 1
        if v is None: unknown += 1; continue
        n["close" if abs(sale - v) <= NEAR * v + 1e-9 else "above" if sale > v else "below"] += 1
    return {"sales": sales, "compared": sales - unknown, "no_value_before": unknown, **n}
