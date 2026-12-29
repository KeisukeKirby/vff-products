"""Collect product image lists from vibram.com (JSON-LD) and barefootinc.jp.

Writes sources/pages.json. Only HTML GETs; safe to re-run.
"""
import concurrent.futures as cf
import json
import re
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
UA = {"User-Agent": "Mozilla/5.0 Chrome/130"}
BFJP = "https://www.barefootinc.jp"


def get(url):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20) as r:
            return r.read().decode("utf-8", "replace")
    except Exception:
        return ""


def vibram_page(args):
    region, slug, sku = args
    gender = "women" if sku.startswith("W") else "men"
    url = f"https://www.vibram.com/{region}/shop/fivefingers/{gender}/{slug}/{sku}.html"
    html = get(url)
    for m in re.finditer(r'<script type="application/ld\+json">(.*?)</script>', html, re.S):
        try:
            d = json.loads(m.group(1))
        except ValueError:
            continue
        if d.get("@type") == "Product" and d.get("sku") == sku and d.get("image"):
            return {"url": url, "sku": sku, "images": [i.split("?")[0] for i in d["image"]]}
    return None


# (slug, sku prefixes, colour suffixes)
CANDIDATES = [
    ("breezandal", ["M43_1", "W43_1"], ["BrownBlack"]),
    ("graspifier", ["M06_1", "W06_1"], ["BasilIvory", "TotalBlack", "IvoryFuchsia"]),
    ("groundsplay", ["M88"], ["Black"]),
    ("groundsplay-ls", ["M32", "W32_2"], ["IvoryOrange", "IvoryPurple", "BlackLime", "TotalBlack"]),
    ("kso-evo", ["M07", "W07"], ["Black", "DeepLakeBlack", "FigAGreen", "FigA.Green"]),
    ("scramkey", ["U46"], ["Black", "DeepLakeBlack"]),
    ("spidrwalk", ["M50", "W50"], ["Fuchsia", "TotalBlack", "LimeGreen"]),
    ("trailope", ["M75", "W75"], ["DeepLake", "Black"]),
    ("trailope-wp", ["M57_1"], ["BrownBlack"]),
    ("v-alpha", ["M71", "W71"], ["Black", "DeepLake", "LimeGreenBlack"]),
    ("v-run", ["M31_2", "W31_2"], ["BlackBlue", "BlackFig", "DustyPink", "FigIvoryAGreen", "BlackLimeBlack"]),
    ("v-soul", ["W72"], ["BabyBlue", "Black", "Fuchsia", "IvoryBasil", "LimeGreen", "Nude", "Purple", "Silver"]),
    ("v-train-2.0", ["M77", "W77"], ["BlackBlack"]),
    ("v-trek", ["M74"], ["BlackBlack", "MilitaryDarkGray", "MilitaryDarkGrey"]),
    ("vi-b-x", ["W87"], ["CharcoalBlack", "IvoryHoney"]),
    ("tieralite", ["M94", "W94"], ["IvoryBlack", "TotalBlack", "TripleBrown"]),
]


def bfjp_item(path):
    html = get(BFJP + path)
    t = re.search(r"<title>([^<]*)", html)
    imgs = []
    for u in re.findall(r'https://[^"\'\s)]+?/shopimages/[^"\'\s)?]+', html):
        if u not in imgs:
            imgs.append(u)
    return {"url": BFJP + path, "title": t.group(1) if t else "", "images": imgs}


def main():
    jobs = [(r, slug, f"{p}_{c}") for r in ("us", "uk") for slug, ps, cs in CANDIDATES for p in ps for c in cs]
    with cf.ThreadPoolExecutor(12) as ex:
        found = [x for x in ex.map(vibram_page, jobs) if x]
    pages = {}
    for x in found:
        pages.setdefault(x["sku"], x)
    items = set()
    for cat in ("vibram-m", "vibram-w", "sale"):
        for page in range(1, 8):
            new = set(re.findall(r"/view/item/\d+", get(f"{BFJP}/view/category/{cat}?page={page}"))) - items
            if not new:
                break
            items |= new
    with cf.ThreadPoolExecutor(8) as ex:
        bfjp = list(ex.map(bfjp_item, sorted(items)))
    out = ROOT / "sources" / "pages.json"
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps({"vibram": pages, "bfjp": bfjp}, ensure_ascii=False, indent=1), encoding="utf-8")
    for sku, p in sorted(pages.items()):
        print(sku, len(p["images"]), p["images"][0].split("/images/")[-1])
    print("bfjp items", len(bfjp))


if __name__ == "__main__":
    main()
