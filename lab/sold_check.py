"""Saved value versus the actual sale (lab measurement, read-only).
Input: lab/sales-fixture.json, a dated read-only copy of the bookkeeper's Task
storage document os/labscore-ebay-sales. These are real owner sales; the saved
value beside each one is an estimate and stays labeled as one. eBay fees are not
recorded for any sale, so nothing here claims what was kept after fees.
Never writes to data/ and never changes a value, ask or listing."""
import json
from pathlib import Path
FIXTURE = Path(__file__).resolve().parent / "sales-fixture.json"
NEAR = 0.10  # within 10% either way counts as "close"

def load(path=FIXTURE):
    if not Path(path).exists(): return None
    return json.loads(Path(path).read_text())

def _num(x):
    try: v = float(x)
    except (TypeError, ValueError): return None
    return v if v > 0 else None

def sales_by_sku(fx):
    """sku -> (sold_date, sale_price), valid rows only; the earliest sale wins."""
    out = {}
    for e in (fx or {}).get("entries", []):
        p, d = _num(e.get("sale_price")), e.get("sold_date")
        if p is None or not d: continue
        if e["sku"] not in out or d < out[e["sku"]][0]: out[e["sku"]] = (d, p)
    return out

def summary(fx, names=None):
    names = names or {}
    rows, unknown = [], 0
    for e in (fx or {}).get("entries", []):
        sale = _num(e.get("sale_price"))
        if sale is None: continue
        v = _num(e.get("value_before"))
        if v is None: unknown += 1; continue
        pct = round((sale - v) / v * 100, 1)
        side = "close" if abs(sale - v) <= NEAR * v else "above" if sale > v else "below"
        row = {"sku": e["sku"], "player": names.get(e["sku"], ""), "sold_date": e.get("sold_date"),
               "sale": sale, "value": v, "pct": pct, "side": side}
        a = _num(e.get("app_value_before"))
        if a is not None and a != v: row["app_value"] = a
        rows.append(row)
    rows.sort(key=lambda r: r["sold_date"] or "", reverse=True)
    n = lambda k: sum(r["side"] == k for r in rows)
    return {"sales": len(rows) + unknown, "compared": len(rows), "no_value_before": unknown,
            "above": n("above"), "close": n("close"), "below": n("below"),
            "sale_total": round(sum(r["sale"] for r in rows), 2), "value_total": round(sum(r["value"] for r in rows), 2),
            "read_at": (fx or {}).get("read_at"), "rows": rows}
