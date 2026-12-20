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
    def test_record_counts_no_change_apart(self):
        g = lambda h, s: {"g30": {"hold_wins": h > s, "hold_net": h, "sell_net": s}}
        log = {"entries": [g(5, 4)] * 10 + [g(3, 4)] * 8 + [g(4, 4)] * 12}
        r = P.record(log)["30"]
        self.assertEqual((r["hold_wins"], r["sell_wins"], r["same"]), (10, 8, 12))
        self.assertEqual(r["label"], "10 hold / 8 sell / 12 no change")
    def test_backtest_windows(self):
        import backtest as B
        H = lambda sku, d, p, k="market": {"sku": sku, "date": d, "price": str(p), "kind": k}
        hist = [H("CARD-1", "2026-09-01", 100), H("CARD-1", "2026-09-28", 130), H("CARD-1", "2026-10-27", 130),
                H("CARD-1", "2026-11-25", 90),
                # a re-pricing inside the window is not market movement
                H("CARD-2", "2026-09-01", 100), H("CARD-2", "2026-09-15", 20, "correction"), H("CARD-2", "2026-09-28", 20),
                # no saved value near day 30, then history ends
                H("CARD-3", "2026-09-01", 100), H("CARD-3", "2026-09-05", 300),
                # sold before the window ended
                H("CARD-4", "2026-09-01", 100), H("CARD-4", "2026-09-28", 500),
                H("CARD-5", "2026-09-01", "bad"), H("CARD-5", "2026-09-28", 0)]
        rows, skipped = B.windows(hist, {"CARD-4": "2026-09-20"}, POL, 30)
        self.assertEqual([(r["sku"], r["from"], r["to"], r["result"]) for r in rows],
                         [("CARD-1", "2026-09-01", "2026-09-28", "hold"), ("CARD-1", "2026-09-28", "2026-10-27", "same"),
                          ("CARD-1", "2026-10-27", "2026-11-25", "sell")])
        self.assertEqual(rows[0]["sell_net"], P.sell_net(100, "CARD-1", POL))
        self.assertEqual(skipped, {"repriced": 1, "no_end_value": 0, "sold": 1})
        s = B.summary(hist, {"CARD-4": "2026-09-20"}, POL, 30)
        self.assertEqual((s["windows"], s["shown"], s["label"]), (3, False, "not shown yet (3)"))
        self.assertNotIn("hold_share_of_moved", s)
        many = [H(f"CARD-{i}", d, p) for i in range(10, 40) for d, p in (("2026-09-01", 100), ("2026-09-28", 110))]
        s = B.summary(many, {}, POL, 30)
        self.assertEqual((s["windows"], s["hold"], s["sell"], s["same"], s["shown"]), (30, 30, 0, 0, True))
        self.assertEqual(s["label"], "hold ahead 30, sell ahead 0, no change 0")
        self.assertEqual(s["by_basis"], {"unknown": {"windows": 30, "hold": 30, "sell": 0, "same": 0}})
        mixed = [dict(H("CARD-50", d, p), basis=b) for d, p, b in (("2026-09-01", 100, "psa"), ("2026-09-28", 100, "est_sold"), ("2026-10-27", 80, "est_sold"))]
        s = B.summary(mixed, {}, POL, 30)
        self.assertEqual(s["by_basis"], {"est_sold": {"windows": 1, "hold": 0, "sell": 1, "same": 0}, "psa": {"windows": 1, "hold": 0, "sell": 0, "same": 1}})
        self.assertEqual(sum(v["windows"] for v in s["by_basis"].values()), s["windows"])
    def test_grade_uses_actual_sale_once(self):
        import sold_check as S
        fx = {"entries": [{"sku": "CARD-1", "sold_date": "2026-12-20", "sale_price": 150, "value_before": 100},
                          {"sku": "CARD-2", "sold_date": "2026-11-01", "sale_price": 999, "value_before": 100},
                          {"sku": "CARD-3", "sold_date": "2027-02-01", "sale_price": 40, "value_before": 100},
                          {"sku": "CARD-4", "sold_date": "2026-12-05", "sale_price": "", "value_before": 100}]}
        sales = S.sales_by_sku(fx)
        self.assertNotIn("CARD-4", sales)
        mk = lambda sku: {"sku": sku, "date": "2026-12-01", "value": 100.0, "ask": None}
        log = {"entries": [mk("CARD-1"), mk("CARD-2"), mk("CARD-3")]}
        hist = [{"sku": s, "date": "2026-12-28", "price": "90", "kind": "market"} for s in ("CARD-1", "CARD-2", "CARD-3")]
        P.grade(log, hist, POL, "2026-12-31", sales)
        a, b, c = (e["g30"] for e in log["entries"])
        self.assertEqual((a["later"], a["actual_sale"], a["sold_date"], a["hold_wins"]), (150, True, "2026-12-20", True))
        self.assertEqual(a["hold_net"], P.sell_net(150, "CARD-1", POL))
        # a sale before the snapshot or after the horizon day is not this grade's outcome
        self.assertEqual((b["later"], "actual_sale" in b), (90, False))
        self.assertEqual((c["later"], "actual_sale" in c), (90, False))
        before = repr(log)
        P.grade(log, hist, POL, "2027-01-05", {"CARD-1": ("2026-12-20", 500)})
        self.assertEqual(repr(log), before)
        P.grade(log, hist, POL, "2027-03-05", sales)
        self.assertEqual((log["entries"][2]["g90"]["later"], log["entries"][2]["g90"]["actual_sale"]), (40, True))
        self.assertEqual(log["entries"][2]["g30"]["later"], 90)
    def test_sold_check_summary(self):
        import sold_check as S
        fx = {"read_at": "x", "entries": [
            {"sku": "A", "sold_date": "2026-10-01", "sale_price": 100, "value_before": 168},
            {"sku": "B", "sold_date": "2026-10-02", "sale_price": 110, "value_before": 100, "app_value_before": 80},
            {"sku": "C", "sold_date": "2026-10-03", "sale_price": 111, "value_before": 100, "app_value_before": 100},
            {"sku": "D", "sold_date": "2026-10-04", "sale_price": 255, "value_before": "not available"},
            {"sku": "E", "sold_date": "2026-10-05", "sale_price": None, "value_before": 5}]}
        s = S.summary(fx, {"A": "Ann"})
        self.assertEqual((s["sales"], s["compared"], s["no_value_before"]), (4, 3, 1))
        self.assertEqual((s["above"], s["close"], s["below"]), (1, 1, 1))
        self.assertEqual([(r["sku"], r["side"], r["pct"]) for r in s["rows"]], [("C", "above", 11.0), ("B", "close", 10.0), ("A", "below", -40.5)])
        self.assertEqual((s["sale_total"], s["value_total"]), (321.0, 368.0))
        self.assertEqual(s["rows"][1]["app_value"], 80); self.assertNotIn("app_value", s["rows"][0]); self.assertNotIn("app_value", s["rows"][2])
        self.assertEqual(s["rows"][2]["player"], "Ann")
        self.assertEqual(S.summary(None)["compared"], 0)
        real = S.load()
        if real:  # the saved fixture stays internally consistent
            r = S.summary(real)
            self.assertEqual(r["compared"] + r["no_value_before"], r["sales"])
            self.assertEqual(len({e["sku"] + e["sold_date"] for e in real["entries"]}), len(real["entries"]))
if __name__ == "__main__": unittest.main()
