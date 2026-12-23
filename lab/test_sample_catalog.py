import json, re, subprocess, sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import sample_catalog as S
ROOT = Path(__file__).resolve().parent.parent
DAY = "2026-12-23"
NODE = """
const M=require(process.argv[1]+'/docs/movement.js'),S=require(process.argv[1]+'/docs/selling.js');
let t='';process.stdin.on('data',d=>t+=d).on('end',()=>{const d=JSON.parse(t),now=process.argv[2];
const move=k=>Object.fromEntries(d.cards.map(c=>{const m=M.card(c,k,now);return [c.sku,[m.direction,m.delta,m.status]]}));
const p=M.portfolio(d.cards,'1M',now),f=S.askFlags(d.cards),at=Date.parse(now+'T14:00:00Z');
console.log(JSON.stringify({m1:move('1M'),w1:move('1W'),m3:move('3M'),up:p.risers.length,down:p.fallers.length,flat:p.flat.length,gap:p.unavailable.length,
 stale:p.stale,asks:f.flagged.map(c=>S.askGap(c)>0?'above':'below'),live:d.cards.filter(c=>S.liveOffer(c,at)).length,
 ended:d.cards.filter(c=>S.bestOffer(c,at)&&!S.liveOffer(c,at)).length}))})
"""
class T(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.d = S.build(DAY)
        out = subprocess.run(["node", "-e", NODE, str(ROOT), DAY], input=json.dumps(cls.d), capture_output=True, text=True, check=True)
        cls.seen = json.loads(out.stdout)          # what the app's own engine makes of the sample
    def test_moves_differ_and_some_cards_fall(self):
        s = self.seen
        self.assertGreaterEqual(s["up"], 2); self.assertGreaterEqual(s["down"], 2); self.assertGreaterEqual(s["flat"], 1); self.assertGreaterEqual(s["gap"], 3)
        deltas = [v[1] for v in s["m1"].values() if v[1] is not None]
        self.assertGreater(len(set(deltas)), 5)                                   # the old sample: every card +17.6%
        self.assertTrue(any(x <= -10 for x in deltas) and any(-10 < x < 0 for x in deltas))   # a mover and a small fall
        self.assertTrue(any(x >= 10 for x in deltas) and any(0 < x < 10 for x in deltas))
        for k in ("w1", "m3"): self.assertTrue({"up", "down", "flat"} <= {v[0] for v in s[k].values()}, k)
    def test_repricing_new_source_new_card_and_no_value_are_never_shown_as_moves(self):
        m = self.seen["m1"]
        self.assertEqual([m[f"DEMO-{n:04d}"][2] for n in (6, 8, 9, 11)], ["rebased", "rebased", "insufficient_history", "unpriced"])
    def test_listings_and_sales_cover_both_sides(self):
        self.assertEqual(set(self.seen["asks"]), {"above", "below"})
        self.assertEqual(self.seen["live"], 1); self.assertGreaterEqual(self.seen["ended"], 2)
        sold = [c for c in self.d["cards"] if c["sold"]]
        gains = [float(c["sold_price"]) - float(c["cost"]) for c in sold if c["cost"]]
        self.assertTrue(min(gains) < 0 < max(gains)); self.assertTrue(any(not c["cost"] for c in sold))
        for c in sold: self.assertTrue(all(p["d"] < c["sold_date"] for p in c["price_series"]))
    def test_dates_read_like_the_real_build(self):
        self.assertRegex(self.d["generated"], r"^[A-Z][a-z]{2} \d{2}, \d{4} · \d{2}:\d{2} UTC$")
        self.assertFalse(self.seen["stale"])
        self.assertEqual(S.build("2027-02-01")["comps_as_of"], "2027-02-01")
    def test_same_shape_as_the_real_file_and_nothing_real_in_it(self):
        real = json.loads((ROOT / "docs" / "data.json").read_text())
        self.assertEqual(set(self.d) - {"lab_sample"}, set(real))
        self.assertEqual(set(self.d["cards"][0]), set(real["cards"][0]))
        self.assertEqual(set(self.d["summary"]), set(real["summary"]))
        self.assertEqual(self.d["radar"]["schema_version"], real["radar"]["schema_version"])     # else the Buy tab is a retired page
        self.assertLessEqual(set(self.d["radar"]), set(real["radar"]) | {"schema_version"})
        self.assertEqual(self.d["app_version"], re.search(r'APP_VERSION = "([^"]+)"', (ROOT / "docs" / "app.js").read_text()).group(1))
        text = json.dumps(self.d)
        self.assertNotRegex(text, r"CARD-\d|MERCH-\d|ebay\.com|https?://(?!www\.w3\.org/2000/svg)")
        mine = {c["player"] for c in self.d["cards"]}
        self.assertFalse(mine & {c["player"] for c in real["cards"]})
        self.assertEqual(self.d["summary"]["total_value"], sum(float(c["asking_price"] or 0) for c in self.d["cards"] if not c["sold"]))
        self.assertEqual(self.d["history"][-1]["v"], self.d["summary"]["total_value"])
if __name__ == "__main__": unittest.main()
