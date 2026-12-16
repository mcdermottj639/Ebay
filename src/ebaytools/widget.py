"""Publish only the approved Card Vault widget fields from a single web build."""

import json
import math
import re
from datetime import date, datetime, timedelta, timezone

MIN_VALUE = 25
MAX_BYTES = 50_000


def _name(card):
    # Never use listing titles, notes, or free-form event text.
    parts = [card.get(k) for k in ("year", "set", "player", "parallel")]
    if card.get("is_merch"):
        parts.append(card.get("item_type"))
    if "rookie patch auto" in (card.get("insert") or "").lower():
        parts.append("RPA")
    serial = str(card.get("serial_run") or "").lstrip("/")
    if serial.isdigit():
        parts.append("/" + serial)
    return " ".join(s.strip() for s in parts if isinstance(s, str) and s.strip())


def _mover(card, name):
    # build_web._price_series supplies dated, positive, deduplicated points.
    points = card.get("price_series") or []
    if not points or card["is_merch"] or points[-1]["p"] < MIN_VALUE:
        return None
    last = points[-1]
    end = date.fromisoformat(last["d"])
    prior = [(date.fromisoformat(p["d"]), p["p"]) for p in points[:-1] if p["p"] > 0]

    def change(days):
        if not prior:
            return None
        target = end - timedelta(days=days)
        # Ties go to the older observation. Never use the endpoint as its own base.
        _, base = min(prior, key=lambda pair: abs(pair[0] - target))
        return round((last["p"] / base - 1) * 100, 2)

    basis = last.get("b")
    if basis not in (None, "sold", "est_sold", "psa", "asking"):
        raise ValueError("Unrecognized widget price basis")
    return {"sku": card["sku"], "name": name, "value": last["p"],
            "chg7": change(7), "chg30": change(30), "basis": basis, "as_of": end.isoformat()}


def _instant(value):
    if not isinstance(value, str) or value.endswith("-00:00"):
        return None
    try:
        stamp = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None
    return stamp if stamp.tzinfo else None


def _amount(value):
    try:
        price = float(str(value).replace(",", "").replace("$", ""))
    except ValueError:
        return None
    return price if math.isfinite(price) and price > 0 else None


def _listing(card, name, now):
    listing = card.get("owner_listing") or {}
    item = listing.get("item_id")
    if item is not None and not re.fullmatch(r"[0-9]{12}", item):
        raise ValueError("Invalid widget listing ID")
    starts, offers = [], []
    for event in listing.get("events", []):
        at = _instant(event.get("occurred_at"))
        if not at or at > now or event.get("item_id", item) != item:
            continue
        if event["type"] == "listed":
            starts.append(at)
        # Same as selling.js liveOffer: highest active offer, most recent on a tie.
        if event["type"] == "offer_received" and listing.get("status") == "listed":
            price = _amount(event.get("price"))
            expires = _instant(event.get("expires_at"))
            if price and now < (expires or at + timedelta(hours=48)):
                offers.append((price, at, expires))
    offer = None
    if offers:
        price, at, expires = max(offers, key=lambda row: row[:2])
        offer = {"price": price, "at": at.isoformat(),
                 "expires_at": expires.isoformat() if expires else None}
    return {"sku": card["sku"], "name": name, "ask": _amount(listing.get("asking_price")),
            "item_id": item, "listed_at": min(starts).isoformat() if starts else None,
            "offer": offer}


def widget_bytes(data):
    """Build from the same timestamp, card records and sold summary as data.json."""
    now = datetime.strptime(data["generated"], "%b %d, %Y · %H:%M UTC").replace(tzinfo=timezone.utc)
    movers, listed, sales = [], [], []
    for card in data["cards"]:
        if card["sold"]:
            if card.get("sold_date"):
                sales.append(date.fromisoformat(card["sold_date"]).isoformat())
            continue
        name = _name(card)
        mover = _mover(card, name)
        if mover:
            movers.append(mover)
        if card["listed"] or (card.get("owner_listing") or {}).get("status") == "listed":
            listed.append(_listing(card, name, now))

    def magnitude(row):
        return max((abs(row[k]) for k in ("chg7", "chg30") if row[k] is not None), default=-1)

    movers.sort(key=magnitude, reverse=True)
    summary = data["summary"]
    sold = {"total": summary["revenue"], "count": summary["sold"],
            "since": min(sales) if sales and len(sales) == summary["sold"] else None}
    public = {"schema": 1, "as_of": now.isoformat(), "min_value": MIN_VALUE,
              "movers": movers, "listed": listed, "sold": sold}
    payload = (json.dumps(public, allow_nan=False, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
    if len(payload) >= MAX_BYTES:
        raise ValueError("Card Vault widget must be under 50 KB")
    return payload
