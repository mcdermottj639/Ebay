import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import build_web

ROOT = Path(__file__).resolve().parents[1]
PRIVATE = "private-sentinel"


def snapshot(*cards):
    return {"generated": "Dec 12, 2026 · 14:08 UTC", "cards": cards,
            "summary": {"sold": 0, "revenue": 0, "profit": PRIVATE}}


def card(sku, series, **changes):
    return {"sku": sku, "year": "2023", "set": "Prizm", "player": "Fixture",
            "parallel": "Gold", "serial_run": "75", "sold": False, "is_merch": False,
            "listed": False, "notes": PRIVATE, "cost": PRIVATE, "buyer": PRIVATE,
            "price_series": [{"d": d, "p": p, "b": "psa"} for d, p in series], **changes}


class WidgetTests(unittest.TestCase):
    def test_nearest_prior_point_percent_cutoff_and_absolute_order(self):
        data = snapshot(
            card("CARD-0001", [("2026-12-01", 25)]),
            card("CARD-0002", [("2026-11-11", 100), ("2026-12-04", 60), ("2026-12-12", 75)]),
            card("CARD-0003", [("2026-12-03", 100), ("2026-12-12", 40)]),
            card("CARD-0004", [("2026-12-01", 200), ("2026-12-12", 24.99)]),
            card("MERCH-0001", [("2026-12-12", 100)], is_merch=True),
            card("CARD-0005", [("2026-12-12", 100)], sold=True, listed=True),
            card("CARD-0006", []))
        result = json.loads(build_web.widget_bytes(data))
        self.assertEqual(result["min_value"], 25)
        self.assertEqual([r["sku"] for r in result["movers"]], ["CARD-0003", "CARD-0002", "CARD-0001"])
        self.assertEqual(result["listed"], [])
        down, mixed, new = result["movers"]
        self.assertEqual(down["chg7"], -60)
        self.assertEqual((mixed["chg7"], mixed["chg30"]), (25, -25))
        self.assertEqual((new["chg7"], new["chg30"]), (None, None))
        self.assertEqual(mixed["name"], "2023 Prizm Fixture Gold /75")
        self.assertEqual(mixed["basis"], "psa")
        self.assertEqual(mixed["as_of"], "2026-12-12")

    def test_only_live_offer_and_public_fields_survive(self):
        item_id = "123456789012"

        def offer(price, when, **attrs):
            return {"type": "offer_received", "occurred_at": when, "price": price,
                    "buyer_handle": PRIVATE, "gmail_id": PRIVATE, "message": PRIVATE, **attrs}

        listing = {"status": "listed", "item_id": item_id, "asking_price": 89,
                   "buyer": PRIVATE, "order_id": PRIVATE, "events": [
                       {"type": "listed", "occurred_at": "2026-11-08T09:00:00-05:00"},
                       offer(99, "2026-12-11T10:00:00Z", expires_at="2026-12-12T14:08:00Z"),
                       offer(98, "2026-12-13T10:00:00Z"), offer(97, "2026-12-09T10:00:00Z"),
                       offer(90, "2026-12-12T10:00:00Z", item_id="987654321012"),
                       offer(79, "2026-12-12T11:00:00Z"), offer(75, "2026-12-12T12:00:00Z")]}
        held = card("CARD-0002", [("2026-12-11", 56)], owner_listing=listing, asking_price=500)
        data = snapshot(held)
        encoded = build_web.widget_bytes(data)
        self.assertNotIn(PRIVATE.encode(), encoded)
        result = json.loads(encoded)
        self.assertEqual(set(result), {"schema", "as_of", "min_value", "movers", "listed", "sold"})
        self.assertEqual(set(result["movers"][0]), {"sku", "name", "value", "chg7", "chg30", "basis", "as_of"})
        self.assertEqual(result["listed"], [{"sku": "CARD-0002", "name": "2023 Prizm Fixture Gold /75",
                                            "ask": 89, "item_id": item_id, "listed_at": "2026-11-08T09:00:00-05:00",
                                            "offer": {"price": 79, "at": "2026-12-12T11:00:00+00:00", "expires_at": None}}])
        data["generated"] = "Dec 16, 2026 · 14:08 UTC"
        self.assertIsNone(json.loads(build_web.widget_bytes(data))["listed"][0]["offer"])

    def test_deployed_build_writes_compact_feed_from_same_snapshot(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(build_web, "DOCS", Path(tmp)):
            self.assertEqual(build_web.main(), 0)
            data = json.loads((Path(tmp) / "data.json").read_bytes())
            payload = (Path(tmp) / "widget.json").read_bytes()
        self.assertLess(len(payload), 50_000)
        self.assertEqual(build_web.widget_bytes(data), payload)
        self.assertNotRegex(payload.decode(), r'(?i)"[^"]*(buyer|handle|order|message|gmail|cost|profit)[^"]*":')
        result = json.loads(payload)
        sold = [c for c in data["cards"] if c["sold"]]
        dates = [c["sold_date"] for c in sold if c["sold_date"]]
        self.assertEqual(result["sold"], {"total": data["summary"]["revenue"], "count": len(sold),
                                          "since": min(dates) if dates and len(dates) == len(sold) else None})
        self.assertEqual(len(result["listed"]), len([c for c in data["cards"] if not c["sold"] and
                                                     (c["listed"] or (c.get("owner_listing") or {}).get("status") == "listed")]))

    def test_size_limit_measured_in_utf8_bytes(self):
        with self.assertRaisesRegex(ValueError, "50 KB"):
            build_web.widget_bytes(snapshot(card("CARD-0001", [("2026-12-11", 60)], player="é"*25_000)))
