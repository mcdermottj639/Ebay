"""docs/widget.json: small, public, and free of buyer, order, Gmail, cost and profit data."""
import copy
import importlib.util
import json
import unittest
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('build_web_widget', ROOT / 'build_web.py')
build = importlib.util.module_from_spec(spec)
spec.loader.exec_module(build)
NOW = datetime(2026, 12, 16, 12, tzinfo=timezone.utc)


def card(sku='CARD-9001', series=None, **kw):
    base = {'sku': sku, 'is_merch': False, 'sold': False, 'listed': False, 'year': '2023', 'set': 'Prizm',
            'brand': 'Panini', 'player': 'Rashee Rice', 'parallel': 'RPA', 'serial_run': '75', 'est_price': '',
            'price_basis': 'est_sold', 'cost': '40', 'notes': 'buyer handle secret', 'owner_listing': None,
            'price_series': series if series is not None else [{'d': '2026-11-16', 'p': 100.0, 'b': 'sold'},
                                                                {'d': '2026-12-09', 'p': 110.0, 'b': 'sold'},
                                                                {'d': '2026-12-16', 'p': 121.0, 'b': 'sold'}]}
    base.update(kw)
    return base


class WidgetTests(unittest.TestCase):
    def test_real_catalog_widget_is_small_and_private(self):
        data = build.build_data(copy.deepcopy(build.catalog.load()))
        widget = build.check_widget(build.build_widget(data, NOW))
        text = json.dumps(widget, ensure_ascii=False)
        self.assertLess(len(text.encode('utf-8')), 50_000)
        for word in ('buyer', 'gmail', 'order', 'message', 'cost', 'profit', 'email', 'thread'):
            self.assertNotIn(word, text.lower(), word)
        self.assertEqual(widget['sold']['total'], data['summary']['revenue'])
        self.assertEqual(widget['sold']['count'], data['summary']['sold'])
        for m in widget['movers']:
            self.assertGreaterEqual(m['value'], 25)
            self.assertEqual(set(m), {'sku', 'name', 'value', 'chg7', 'chg30', 'basis', 'as_of'})
        for r in widget['listed']:
            self.assertEqual(set(r), {'sku', 'name', 'ask', 'item_id', 'listed_at', 'offer'})
            if r['offer']:
                self.assertEqual(set(r['offer']), {'price', 'at', 'expires_at'})

    def test_changes_name_and_filters(self):
        w = build.build_widget({'cards': [card(),
                                          card('CARD-9002', series=[{'d': '2026-12-16', 'p': 24.99}]),
                                          card('MERCH-9003', is_merch=True),
                                          card('CARD-9004', sold=True)], 'summary': {}}, NOW)
        self.assertEqual([m['sku'] for m in w['movers']], ['CARD-9001'])
        m = w['movers'][0]
        self.assertEqual(m['name'], '2023 Prizm Rashee Rice RPA /75')
        self.assertEqual((m['chg7'], m['chg30'], m['basis'], m['value']), (10.0, 21.0, 'sold', 121.0))

    def test_no_baseline_means_null_never_zero(self):
        corrected = [{'d': '2026-11-16', 'p': 100.0}, {'d': '2026-12-09', 'p': 110.0, 'c': 1}, {'d': '2026-12-16', 'p': 121.0}]
        w = build.build_widget({'cards': [card('CARD-1', series=[{'d': '2026-12-16', 'p': 90.0}]),
                                          card('CARD-2', series=corrected),
                                          card('CARD-3', est_price='80')], 'summary': {}}, NOW)
        by = {m['sku']: m for m in w['movers']}
        self.assertEqual((by['CARD-1']['chg7'], by['CARD-1']['chg30']), (None, None))
        self.assertEqual((by['CARD-2']['chg7'], by['CARD-2']['chg30']), (10.0, None))
        self.assertEqual((by['CARD-3']['chg7'], by['CARD-3']['chg30']), (None, None))

    def test_listed_offer_amount_and_timing_only(self):
        listing = {'status': 'listed', 'asking_price': 80, 'item_id': '336899411399', 'events': [
            {'type': 'listed', 'occurred_at': '2026-11-15T18:59:00-05:00'},
            {'type': 'offer_received', 'occurred_at': '2026-12-15T10:00:00-05:00', 'price': 45, 'buyer': 'secret'},
            {'type': 'offer_received', 'occurred_at': '2026-12-15T11:00:00-05:00', 'price': 60,
             'expires_at': '2026-12-17T11:00:00-05:00'},
            {'type': 'offer_received', 'occurred_at': '2026-12-01T10:00:00-05:00', 'price': 75}]}
        w = build.build_widget({'cards': [card(listed=True, owner_listing=listing)], 'summary': {}}, NOW)
        row = w['listed'][0]
        self.assertEqual(row['listed_at'], '2026-11-15T18:59:00-05:00')
        self.assertEqual(row['offer'], {'price': 60.0, 'at': '2026-12-15T11:00:00-05:00', 'expires_at': '2026-12-17T11:00:00-05:00'})
        self.assertNotIn('secret', json.dumps(w))
        listing['events'] = listing['events'][:1]
        self.assertIsNone(build.build_widget({'cards': [card(listed=True, owner_listing=listing)], 'summary': {}}, NOW)['listed'][0]['offer'])

    def test_gate_rejects_private_fields_and_size(self):
        for key in ('buyer', 'buyer_handle', 'order_id', 'gmail_id', 'cost', 'net_profit', 'message'):
            with self.subTest(key=key), self.assertRaises(ValueError):
                build.check_widget({'movers': [{key: 'x'}]})
        with self.assertRaises(ValueError):
            build.check_widget({'movers': ['x' * 60_000]})


if __name__ == '__main__':
    unittest.main()
