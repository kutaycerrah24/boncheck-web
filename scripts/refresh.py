"""Read public catalog pages and save a dated offer snapshot for BonCheck."""

import argparse
import json
import re
from datetime import date, datetime, timedelta
from decimal import Decimal, InvalidOperation
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import urlopen
from zoneinfo import ZoneInfo

from lxml import html
from lxml.etree import ParserError

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = ROOT / "dist" / "data" / "offers.json"
BERLIN = ZoneInfo("Europe/Berlin")
SOURCES = {
    "rewe": "https://www.rewe.de/angebote/wuerzburg/461984/rewe-rottendorfer-strasse-67/",
    "edeka": "https://www.edeka.de/maerkte/421377/angebote/",
    "aldi-sued": "https://www.aldi-sued.de/angebote",
    "aldi-nord": "https://www.aldi-nord.de/angebote.html",
    "penny": "https://www.penny.de/angebote/",
    "kaufland": "https://filiale.kaufland.de/angebote/uebersicht.html",
    "rossmann": "https://www.rossmann.de/de/assets/angebote/m/angebote",
}
BRANCHES = {
    "rewe": {"city": "Würzburg", "address": "Rottendorfer Straße 67", "postalCode": "97074"},
    "edeka": {"city": "Würzburg", "address": "Nürnberger Straße 61", "postalCode": "97076"},
}


def clean(text):
    return " ".join(text.split())


def css_class(name):
    return f'contains(concat(" ", normalize-space(@class), " "), " {name} ")'


def by_class(node, name):
    return node.xpath(f'.//*[{css_class(name)}]')


def first_text(node, name):
    return next((clean(child.text_content()) for child in by_class(node, name) if clean(child.text_content())), "")


def first_attr(node, xpath, default=""):
    return next((value.strip() for value in node.xpath(xpath) if value.strip()), default)


def euros(text):
    match = re.search(r'(?<!\d)(\d{1,5})[.,](\d{2})(?!\d)', text or "")
    return int(match[1]) * 100 + int(match[2]) if match else None


def price_cents(value):
    try:
        value = Decimal(str(value)) * 100
        return int(value) if value.is_finite() and value > 0 else None
    except InvalidOperation:
        return None


def date_in(text, today):
    match = re.search(r'(?<!\d)(\d{1,2})\.(\d{1,2})\.(\d{4})?', text)
    if not match:
        return None
    years = [int(match[3])] if match[3] else [today.year - 1, today.year, today.year + 1]
    candidates = []
    for year in years:
        try:
            candidates.append(date(year, int(match[2]), int(match[1])))
        except ValueError:
            continue
    return min(candidates, key=lambda day: abs(day - today), default=None)


def safe_url(value, base):
    if not value:
        return ""
    url = urljoin(base, value)
    return url if urlsplit(url).scheme == "https" else ""


def offer(store, key, title, price, start, end, **extra):
    return {
        "id": f"{store}/{key}", "store": store, "name": title, "price": price,
        "start": start.isoformat() if start else None, "end": end.isoformat() if end else None,
        "source": SOURCES[store], "place": BRANCHES.get(store), **extra,
    }


def rewe(doc, today):
    for node in doc.xpath('//*[@data-controller="offer"]'):
        info = first_text(node, "cor-offer-information__title")
        price = euros(first_text(node, "cor-offer-price-arrow__new") or first_text(node, "cor-offer-price__tag-price"))
        match = re.fullmatch(r'(\d{4})/(\d{1,2})', node.get("data-offer-week", ""))
        if not info or price is None or not match:
            continue
        start = date.fromisocalendar(int(match[1]), int(match[2]), 1)
        duration = first_text(node, "cor-offer-price__tag-label")
        category = clean(node.get("data-category", "").replace("-", " "))
        yield offer("rewe", node.get("data-offer-id"), info, price, start, start + timedelta(days=6),
                    details=clean(" ".join(item.text_content() for item in by_class(node, "cor-offer-information__additional"))),
                    image=safe_url(first_attr(node, './/img/@data-src | .//img/@src'), SOURCES["rewe"]),
                    app="bonus" in category.lower(), category=category, label=duration, discount=None)


def edeka(doc, today):
    for node in doc.xpath('//*[@data-tracking-event and contains(@data-tracking-event,"show_promotion")]'):
        try:
            _, meta = json.loads(node.get("data-tracking-event"))
            end = date.fromisoformat(meta["promotion_item_expiration_date"][:10])
            price = round(float(meta["promotion_item_price"]) * 100)
        except (ValueError, KeyError, TypeError):
            continue
        title = meta.get("promotion_item_name")
        if not title:
            continue
        start = end - timedelta(days=end.weekday())
        visible = clean(node.text_content())
        starts_later = re.search(r'\bab\s+(\d{1,2}\.\d{1,2}\.)', visible, re.I)
        if starts_later:
            start = date_in(starts_later[1], end) or start
        percent = re.search(r'-(\d{1,2})\s*%', visible)
        details = first_attr(node, './/p[contains(@class,"line-clamp")]/text()')
        details = clean(details)
        media = first_attr(node, './/img/@src | .//img/@data-src')
        link = first_attr(node, './/a[starts-with(@href,"#angebot-")]/@href')
        raw_type = str(meta.get("promotion_item_type") or "")
        key = meta.get("promotion_id") or link or clean(title)
        yield offer("edeka", f"{key}/{price}/{end}", clean(title), price, start, end,
                    details=details, image=safe_url(media, SOURCES["edeka"]),
                    app="app preis" in visible.casefold() or "app" in raw_type.casefold() or bool(meta.get("coupon_assignment_id")),
                    category=meta.get("promotion_item_category") or "", discount=int(percent[1]) if percent else None,
                    url=safe_url(link, SOURCES["edeka"]))


def aldi_sued(doc, today):
    week = next((clean(h.text_content()) for h in doc.xpath('//h2') if "Wochenangebote Mo." in h.text_content()), "")
    days = re.findall(r'\d{1,2}\.\d{1,2}\.(?:\d{4})?', week)
    week_start, week_end = (None, None)
    if len(days) >= 2:
        week_start, week_end = (date_in(value, today) for value in days[:2])
    for node in doc.xpath(f'//div[{css_class("product-tile")}]'):
        headings = node.xpath('(preceding::h2)[last()]')
        heading = clean(headings[0].text_content()) if headings else ""
        if not re.match(r'^(?:Wochenangebote|Alle\s+(?:Wochenangebote|Angebote ab)|Angebote(?: ab| zum Wochenende))', heading):
            continue
        title = first_text(node, "product-tile__name")
        price = euros(first_text(node, "base-price__discounted") or first_text(node, "base-price__regular"))
        link = first_attr(node, './/a[contains(@href,"/produkt/")]/@href')
        if not title or price is None or not link:
            continue
        start = (date_in(heading, today) if not heading.startswith("Wochenangebote") else None) or week_start
        availability = re.search(r'Verfügbar (?:ab|seit)\s+(\d{1,2}\.\d{1,2}\.\d{4})', clean(node.text_content()))
        if availability:
            start = date_in(availability[1], today) or start
        if not start:
            continue
        end = week_end if week_start and week_end and week_start <= start <= week_end else None
        percent = re.search(r'Spare\s+(\d{1,2})\s*%', clean(node.text_content()))
        media = first_attr(node, './/img/@src')
        amount = first_text(node, "product-tile__comparison-price")
        yield offer("aldi-sued", f"{link.split('-')[-1]}/{start}", title, price, start, end,
                    details=amount, image=safe_url(media, SOURCES["aldi-sued"]), url=safe_url(link, SOURCES["aldi-sued"]),
                    app=False, category=heading, discount=int(percent[1]) if percent else None)


def aldi_nord(doc, today):
    for node in doc.xpath(f'//div[{css_class("product-tile")}]'):
        title = first_text(node, "product-tile__content__upper__product-name")
        price = euros(first_text(node, "tag__label--price"))
        link = first_attr(node, './/a[contains(@href,"/produkt/")]/@href')
        section = node.xpath(f'ancestor::*[{css_class("product-tile-grid")}][1]')
        match = re.search(r'Ab-[A-Za-z]+--(\d{1,2})-(\d{1,2})--', section[0].get("id", "")) if section else None
        if not title or price is None or not link or not match:
            continue
        start = date_in(f"{match[1]}.{match[2]}.", today)
        percent = re.search(r'-(\d{1,2})\s*%', clean(node.text_content()))
        old = first_text(node, "strike-price")
        yield offer("aldi-nord", f"{link.split('/')[-1]}/{start}", title, price, start, None,
                    details=first_text(node, "tag__marker--salesunit"), image=safe_url(first_attr(node, './/img/@src'), SOURCES["aldi-nord"]),
                    url=safe_url(link, SOURCES["aldi-nord"]), app=False, category="", discount=int(percent[1]) if percent and old else None)


def penny(doc, today):
    for markup in doc.xpath('//script[@type="application/ld+json"]/text()'):
        try:
            block = json.loads(markup)
        except ValueError:
            continue
        for catalog in block.get("@graph", []):
            if catalog.get("@type") != "OfferCatalog":
                continue
            for entry in catalog.get("itemListElement", []):
                product = entry.get("item", {})
                terms = product.get("offers", {})
                price = price_cents(terms.get("price"))
                if not product.get("name") or not price or terms.get("priceCurrency") != "EUR":
                    continue
                try:
                    start = date.fromisoformat(terms["validFrom"])
                    end = date.fromisoformat(terms["validThrough"])
                except (KeyError, ValueError, TypeError):
                    continue
                url = safe_url(product.get("url"), SOURCES["penny"])
                yield offer("penny", f'{product.get("@id")}/{start}/{price}', clean(product["name"]), price,
                            start, end, details=clean(product.get("description") or ""),
                            image=safe_url(product.get("image"), SOURCES["penny"]), url=url,
                            app="app" in (terms.get("description") or "").casefold(),
                            category=catalog.get("name", ""), discount=None)


def kaufland(doc, today):
    for script in doc.xpath('//script[contains(text(), "offerData")]/text()'):
        location = re.search(r'"offerData"\s*:\s*', script)
        if not location:
            continue
        catalog = json.JSONDecoder().raw_decode(script[location.end():])[0]
        for cycle in catalog.get("cycles", []):
            for category in cycle.get("categories", []):
                for item in category.get("offers", []):
                    price = price_cents(item.get("price"))
                    app = not price and bool(item.get("loyaltyFormattedPrice"))
                    if app:
                        price = euros(item["loyaltyFormattedPrice"])
                    if not price or not item.get("title") or not item.get("offerId"):
                        continue
                    try:
                        start = date.fromisoformat(item["salesFrom"])
                        end = date.fromisoformat(item["salesTo"])
                    except (KeyError, ValueError, TypeError):
                        continue
                    discount = item.get("loyaltyDiscount" if app else "discount")
                    title = clean(" ".join((item["title"], item.get("subtitle") or "")))
                    unit = clean(item.get("unit") or "")
                    detail = clean(" ".join((unit if unit != "je" else "", item.get("basePrice") or "")))
                    yield offer("kaufland", f'{item["offerId"]}/{start}/{price}', title, price,
                                start, end, details=detail, image=safe_url(item.get("listImage"), SOURCES["kaufland"]),
                                app=app, category=category.get("displayName", ""), discount=discount or None)


def rossmann(doc, today):
    for node in doc.xpath('//*[@data-item-enabled="true" and @data-item-id and @data-item-name]'):
        price = euros(first_attr(node, './/*[contains(text(), "Artikelpreis")]/text()'))
        relative = first_attr(node, './/a[contains(@href,"/p/")]/@href')
        if not price or not relative:
            continue
        name = clean(f'{node.get("data-item-brand", "")} {node.get("data-item-name", "")}')
        promotion = re.search(r'(\d{1,2})\s*%\s*Sparen', clean(node.text_content()), re.I)
        detail = first_attr(node, './/*[contains(text(), "1 kg =") or contains(text(), "1 l =")]/text()')
        yield offer("rossmann", node.get("data-item-id"), name, price, None, None,
                    details=clean(detail), image=safe_url(first_attr(node, './/figure//img/@src'), SOURCES["rossmann"]),
                    url=safe_url(relative, SOURCES["rossmann"]), app=False, online=True,
                    category="", discount=int(promotion[1]) if promotion else None)


PARSERS = {"rewe": rewe, "edeka": edeka, "aldi-sued": aldi_sued, "aldi-nord": aldi_nord,
           "penny": penny, "kaufland": kaufland, "rossmann": rossmann}
MINIMUM_COUNTS = {"rewe": 5, "edeka": 30, "aldi-sued": 8, "aldi-nord": 15,
                  "penny": 15, "kaufland": 30, "rossmann": 6}


def unique(rows):
    items = {}
    for row in rows:
        current = items.get(row["id"])
        if not current or (not current["details"] and row["details"]):
            items[row["id"]] = row
    return list(items.values())


def refresh():
    timestamp = datetime.now(BERLIN)
    previous = json.loads(SNAPSHOT.read_text()) if SNAPSHOT.exists() else {"sources": {}}
    sources = previous["sources"]
    successes = 0
    for store, url in SOURCES.items():
        last = sources.get(store, {"offers": [], "updatedAt": None})
        try:
            with urlopen(url, timeout=16) as response:
                markup = response.read(8_000_000).decode("utf-8", errors="replace")
            items = unique(PARSERS[store](html.fromstring(markup), timestamp.date()))
            if len(items) < MINIMUM_COUNTS[store]:
                raise ValueError(f"only {len(items)} offers appeared in the page")
            sources[store] = {"offers": items, "updatedAt": timestamp.isoformat(), "failed": False}
            successes += 1
            print(f"{store}: {len(items)} offers")
        except (OSError, ParserError, ValueError, TypeError) as error:
            sources[store] = {**last, "failed": True}
            print(f"{store}: kept last snapshot ({error})")
    staged = SNAPSHOT.with_suffix(".tmp")
    staged.write_text(json.dumps({"checkedAt": timestamp.isoformat(), "sources": sources}, ensure_ascii=False, separators=(",", ":")) + "\n")
    staged.replace(SNAPSHOT)
    return 0 if successes else 1


if __name__ == "__main__":
    argparse.ArgumentParser(description=__doc__).parse_args()
    raise SystemExit(refresh())
