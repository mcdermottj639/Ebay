import sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import paper_log as P
POL = {"fee_rate": .1325, "per_order_fee": .4, "resale_buyer_tax_rate": .08, "outbound_shipping": 8,
       "outbound_shipping_premium": 16, "supplies": 2, "fee_threshold": 7500}
class T(unittest.TestCase):
    def test_snapshot_append_only(self):
        log = {"entries": []}
        cards = [{"sku": "CARD-1", "asking_price": "10"}, {"sku": "CARD-2", "asking_price": "5", "sold": True},
                 {"sku": "CARD-3", "asking_price": ""}]
        self.assertEqual(P.snapshot(log, cards, "2026-12-14"), 1)
        self.assertEqual(P.snapshot(log, cards, "2026-12-15"), 0)
        self.assertEqual(log["entries"][0]["date"], "2026-12-14")
    def test_grade_once_after_30_days(self):
        log = {"entries": [{"sku": "CARD-1", "date": "2026-12-01", "value": 100.0, "ask": None}]}
        hist = [{"sku": "CARD-1", "date": "2026-12-20", "price": "130", "kind": "market"},
                {"sku": "CARD-1", "date": "2026-12-25", "price": "10", "kind": "correction"}]
        P.grade(log, hist, POL, "2026-12-20"); self.assertNotIn("g30", log["entries"][0])
        P.grade(log, hist, POL, "2026-12-31"); g = log["entries"][0]["g30"]
        self.assertEqual(g["later"], 130); self.assertTrue(g["hold_wins"])
        P.grade(log, hist, POL, "2027-01-15"); self.assertEqual(log["entries"][0]["g30"]["graded_on"], "2026-12-31")
    def test_net_math(self):
        self.assertEqual(P.sell_net(100, "CARD-1", POL), round(100 - (108 * .1325 + .4) - 8 - 2, 2))
    def test_hidden_under_30(self):
        log = {"entries": [{"g30": {"hold_wins": True}}]}
        self.assertEqual(P.record(log)["30"]["label"], "not shown yet (1)")
    def test_ask_flags(self):
        cards = [{"sku": "A", "listed": True, "asking_price": "100", "owner_listing": {"asking_price": 120}},
                 {"sku": "B", "listed": True, "asking_price": "100", "owner_listing": {"asking_price": 119.99}},
                 {"sku": "C", "listed": True, "asking_price": "100", "owner_listing": {"asking_price": 70}},
                 {"sku": "D", "listed": True, "sold": True, "asking_price": "100", "owner_listing": {"asking_price": 300}},
                 {"sku": "E", "listed": False, "asking_price": "100", "owner_listing": {"asking_price": 300}},
                 {"sku": "F", "listed": True, "asking_price": "", "owner_listing": {"asking_price": 300}}]
        r = P.ask_flags(cards)
        self.assertEqual(r["listed"], 3)
        self.assertEqual([(f["sku"], f["side"], f["pct"]) for f in r["flagged"]], [("C", "below", -30.0), ("A", "above", 20.0)])
if __name__ == "__main__": unittest.main()
