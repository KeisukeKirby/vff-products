"""Build side PNGs, gallery WebPs, data/images.json and contact sheets.

usage: python -X utf8 tools/build_images.py [--side-only] [id ...]
Run tools/collect_sources.py and tools/extract_xls_images.py first
(sources/pages.json, sources/img_raw/po_xls). Needs Pillow and numpy.
Downloads are cached in sources/img_raw/.
"""
import hashlib
import io
import json
import sys
import time
import urllib.request
import zipfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "sources" / "img_raw"
HOME = Path.home()
ZIPS = HOME / "Downloads/AW/Media/Product Image"
POSTER = HOME / "Downloads/AW/Product Lineup/Vibram_CATEGORY_SEP_2026_new_price.jpg"
LEGACY = HOME / "projects/vibram-lineup/public/img"

CANVAS_W, CANVAS_H = 1200, 750
SHOE_W, BOTTOM_GAP, MAX_BYTES = 1040, 110, 300_000
Image.MAX_IMAGE_PIXELS = None

PAGES = json.loads((ROOT / "sources/pages.json").read_text(encoding="utf-8"))
VCOM = {v["sku"]: v["images"] for v in json.loads((ROOT / "data/vibram_com_2026-11.json").read_text(encoding="utf-8"))}
BFJP = {p["url"][-3:]: p["images"] for p in PAGES["bfjp"]}


def V(sku):
    """vibram.com pack shots for a SKU: [lateral, other angles...]."""
    urls = PAGES["vibram"][sku]["images"] if sku in PAGES["vibram"] else VCOM[sku]
    return [u + "?sw=2000&sh=2500" for u in urls if "gym%20isi" not in u and not u.endswith("/45.jpg")]


def Z(zipname, folder):
    with zipfile.ZipFile(ZIPS / zipname) as z:
        return sorted(f"zip:{zipname}::{n}" for n in z.namelist() if folder in n and n.lower().endswith((".jpg", ".png")))


def off(urls, **kw):
    return dict(side=urls[0], quality="official", gallery=urls[1:], **kw)


def poster(box, pair, **kw):
    return dict(side=f"poster:{box}", quality="poster", gallery=[f"legacy:{pair}"], **kw)


def nolateral(fallback, pair, note):
    return dict(side=None, quality="substitute", gallery=[pair], fallback=fallback,
                notes="No true lateral photo of this colourway was found, so side is null. " + note)


def po(n):
    return f"file:po_xls/xls_{n:02d}.png"


PO_NOTE = "Only the small (about 150-250px) two-shoe shot embedded in the SS27 distributor PO form exists; fallback is its front shoe (3/4 view, upscaled, soft)."
UP_NOTE = "Only a small (240-300px) two-shoe shot from the previous lineup page exists; fallback is its front shoe (3/4 view, upscaled, soft)."


def manifest():
    fw = "FW26 (1).zip"
    white = "产品白底图.zip"
    soul = lambda style: Z(fw, f"V-Soul/{style}/")
    soul_wh = lambda c: [f"zip:{white}::产品白底图/V-Soul {c}/LOW Resolution/V-SOUL {c} {a}.png" for a in ("lat", "top", "back")]
    m = {
        "breezandal_black": off(V("M43_1_Black")),
        "breezandal_brownblack": nolateral(po(31), po(31), PO_NOTE),
        "breezandal_ivorygreen": off(V("M43_1_IvoryGreen")),
        "breezandal_mustardblack": off(V("M43_1_MustardBlack")),
        "graspifier_basilivory": nolateral(po(12), po(12), PO_NOTE),
        "graspifier_ivoryfuchsia": off(V("M06_1_IvoryFuchsia"), notes="Page SKU is M06_1 but the files are women's style 26W0604."),
        "graspifier_totalblack": off(V("M06_1_TotalBlack")),
        "groundsplay_black": off(V("M88_Black")),
        "groundsplayls_blacklime": off(V("M32_BlackLime")),
        "groundsplayls_ivorydeeplake": off(V("M32_IvoryDeepLake")),
        "groundsplayls_ivoryorange": nolateral(po(4), po(4), PO_NOTE),
        "groundsplayls_ivorypurple": nolateral(po(5), po(5), PO_NOTE),
        "groundsplayls_totalblack": off(V("M32_TotalBlack")),
        "ksoevo_black": off(V("M07_Black")),
        "ksoevo_deeplakeblack": off(V("W07_DeepLakeBlack")),
        "ksoevo_figagreen": off(V("W07_FigAGreen")),
        "scramkey_black": off(V("U46_Black")),
        "scramkey_deeplakeblack": off(V("U46_DeepLakeBlack")),
        "spidrwalk_brownblack": off(V("M50_BrownBlack")),
        "spidrwalk_fuchsia": off(V("M50_Fuchsia"), notes="Files are style 26M5004, listed on vibram.com under M50_Fuchsia."),
        "spidrwalk_limegreen": off(V("M50_LimeGreen")),
        "spidrwalk_totalblack": off(V("M50_TotalBlack")),
        "tieralite_ivoryblack": nolateral("legacy:up_tieraivoryblack.webp", "legacy:up_tieraivoryblack.webp", UP_NOTE),
        "tieralite_totalblack": nolateral("legacy:up_tieratotalblack.webp", "legacy:up_tieratotalblack.webp", UP_NOTE),
        "tieralite_triplebrown": nolateral("legacy:up_tieratriplebrown.webp", "legacy:up_tieratriplebrown.webp", UP_NOTE),
        "trailope_black": off(V("M75_Black")),
        "trailope_deeplake": off(V("M75_DeepLake"), notes="Files are style 26M7506, listed on vibram.com under M75_DeepLake."),
        "trailopewp_brownblack": off(V("M57_1_BrownBlack")),
        "valpha_black": off(V("W71_Black")),
        "valpha_deeplake": off(V("W71_DeepLake")),
        "valpha_limegreenblack": off(V("W71_LimeGreenBlack")),
        "vrun_blacklimeblack": off(V("M31_2_BlackLimeBlack")),
        "vrun_blackblue": dict(side="file:drive2/vrun_blackblue_1.jpg", quality="official",
                               gallery=["file:drive2/vrun_blackblue_%s.jpg" % n for n in (7, 3, 5, 2, 4, 6)],
                               notes="Pack shots supplied by Barefoot Inc (Drive folder 'V-Run_Black_Blue')."),
        "vrun_blackfig": off(V("W31_2_BlackFig")),
        "vrun_brownivoryblack": off(V("M31_2_BrownIvoryBlack")),
        "vrun_dustypink": dict(side="file:drive/vrun_dustypink_5.png", quality="official",
                               gallery=["file:drive/vrun_dustypink_%s.png" % n for n in ("0", "4", "3", "1", "2")],
                               notes="Pack shots supplied by Barefoot Inc (Drive folder 'V-RUN 25W7003 DUSTY PINK', 600px)."),
        "vrun_figivoryagreen": off(V("M31_2_FigIvoryAGreen"), notes="vibram.com file names say Black_Fig; the photo itself shows Fig/Ivory/A.Green."),
        "vrun_totalblack": off(V("M31_2_TotalBlack")),
        "vrun_totalivory": off(V("M31_2_TotalIvory")),
        "vsoul_babyblue": off(soul("26W7205_V-Soul_Baby Blue")),
        "vsoul_black": off(soul_wh("black")[:1] + soul_wh("black")[1:] + soul("V-Soul_Black")[1:]),
        "vsoul_fuchsia": dict(side="file:drive2/vsoul_fuchsia_2.jpg", quality="official",
                              gallery=["file:drive2/vsoul_fuchsia_%s.jpg" % n for n in "6543"],
                              notes="Pack shots supplied by Barefoot Inc (Drive folder 'V-SOUL_26W7204_Fucsia')."),
        "vsoul_ivorybasil": nolateral(po(9), po(9), PO_NOTE),
        "vsoul_limegreen": dict(side="file:drive2/vsoul_7203_0715.jpg", quality="official",
                                gallery=["file:drive2/vsoul_7203_%s.jpg" % n for n in ("0698", "0913", "0702", "0199")],
                                notes="Pack shots supplied by Barefoot Inc (Drive folder 'V_Soul_26W7203')."),
        "vsoul_nude": dict(side="file:drive/vsoul_nude_LATERAL.jpg", quality="official",
                           gallery=["file:drive/vsoul_nude_%s.jpg" % n for n in ("MAIN", "TOP", "MEDIAL", "SOLE")],
                           notes="Pack shots supplied by Barefoot Inc (Drive folder 'V-Soul_W_Nude', style 18W7203)."),
        "vsoul_purple": off(soul("26W7206_V-Soul_Purple")),
        "vsoul_silver": off(soul_wh("silver") + V("W72_Silver")[1:3]),
        "vtrain20_blackblack": dict(side="file:drive/vtrain_c.jpg", quality="official",
                                    gallery=["file:drive/vtrain_%s.jpg" % n for n in ("e", "b", "a", "f")],
                                    notes="Pack shots supplied by Barefoot Inc (Drive folder 'V-TRAIN 2.0_20M7701_Black_Black')."),
        "vtrek_blackblack": dict(side=BFJP["012"][1], quality="official", gallery=[BFJP["012"][i] for i in (2, 4, 5, 11, 3)],
                                 notes="Lateral pack shot taken from barefootinc.jp (500px, slightly upscaled)."),
        "vtrek_militarydarkgray": dict(side=BFJP["014"][1], quality="official", gallery=[BFJP["014"][i] for i in (5, 8, 0, 3, 7)],
                                       notes="Lateral pack shot taken from barefootinc.jp item 18M7402 (500px, slightly upscaled)."),
        "vibx_charcoalblack": nolateral("legacy:up_vibxcharcoalblack.webp", "legacy:up_vibxcharcoalblack.webp", UP_NOTE),
        "vibx_ivoryhoney": nolateral(po(18), po(18), PO_NOTE + " Matches the legacy 'SS Ivory/Honey' picture."),
    }
    return m


# --- one order for every detail gallery ------------------------------------
# After the side view: Pair, Top, Detail close-up, Medial / other side, Back, Sole, then Worn photos last.
# ORDER tags each gallery source of a colourway, in manifest order ("-" drops a duplicate).
KINDS = "PTDMBSW"
ORDER = {
    "breezandal_black": "SBDTP", "breezandal_ivorygreen": "SBDTP", "breezandal_mustardblack": "SBDTP",
    "graspifier_ivoryfuchsia": "SDBTP", "graspifier_totalblack": "SDTP", "groundsplay_black": "SDTP",
    "groundsplayls_blacklime": "SBDTP", "groundsplayls_ivorydeeplake": "SDBTWP", "groundsplayls_totalblack": "SBDTP",
    "ksoevo_black": "SDBP", "ksoevo_deeplakeblack": "PTDBS", "ksoevo_figagreen": "SDBTP",
    "scramkey_black": "SBDTP", "scramkey_deeplakeblack": "SBDTP",
    "spidrwalk_brownblack": "SDBTWP", "spidrwalk_fuchsia": "SBDTP", "spidrwalk_limegreen": "SBDTP", "spidrwalk_totalblack": "SBDTP",
    "trailope_black": "SDTMP", "trailope_deeplake": "SBDDTP", "trailopewp_brownblack": "SDTWP",
    "valpha_black": "SDBTP", "valpha_deeplake": "SDBTP", "valpha_limegreenblack": "SBDTP",
    "vrun_blacklimeblack": "SDBTP", "vrun_blackblue": "PTDMBS", "vrun_blackfig": "SDBTP", "vrun_brownivoryblack": "SDBTWP",
    "vrun_dustypink": "PTDSB", "vrun_figivoryagreen": "SDBTP", "vrun_totalblack": "SBDWP", "vrun_totalivory": "SDBTP",
    "vsoul_babyblue": "SDBTP", "vsoul_black": "TBSD--P", "vsoul_fuchsia": "PDBS", "vsoul_limegreen": "PTDB",
    "vsoul_nude": "PTMS", "vsoul_purple": "SDBTP", "vsoul_silver": "TBSD",
    "vtrain20_blackblack": "PMTS", "vtrek_blackblack": "MSTPT", "vtrek_militarydarkgray": "TPTPM"  # both tops: pair from above first, like the other models,
}

# Worn photos per colourway — only colours we carry, matched by eye against the pack shots.
# Numbers index sources/worn_local.txt (W), hero_scene.txt (S), hero_all.txt (L), hero_more.txt (G).
AW = HOME / "Downloads/AW"
_rows = lambda f: [l.split("\t") for l in (ROOT / "sources" / f).read_text(encoding="utf-8").splitlines() if l]
_W = lambda i: "aw:" + {int(r[0]): r[1] for r in _rows("worn_local.txt")}[i]
_L = lambda i: "aw:Product Lineup/New Outdoor and Running lifestyle Assets/" + {int(r[0]): r[1] for r in _rows("hero_all.txt")}[i]
_G = lambda i: "aw:" + {int(r[0]): r[2] for r in _rows("hero_more.txt")}[i]
_S = lambda i: "zip:OneDrive_2026-06-16 (1).zip::" + {int(r[0]): r[1] for r in _rows("hero_scene.txt")}[i]
_V = lambda i: f"file:drive4/v{i}.jpg"  # VIBRAM > Marketing tree (not link-shared); numbers index sources/vibram_mkt.tsv
_X = lambda n: f"file:drive5/{n}.jpg"  # VIBRAM > Marketing originals fetched at full size (s<number> = row in sources/vibram_mkt.tsv)
_D = lambda i: f"file:drive3/d{i}.jpg"  # shared Drive, VFF_2024 shoot; numbers index sources/drive_sel.tsv
WORN = {
    "vrun_blacklimeblack": [(_W, 26), (_W, 36)],
    "vrun_blackblue": [(_W, 44)],
    "vrun_figivoryagreen": [(_S, 55), (_X, "s211"), (_S, 58), (_S, 60), (_X, "s216"), (_X, "s217")],  # Marketing rows 210/213/215 are the same photos as S55/S58/S60
    "vrun_totalblack": [(_S, 43)],  # S32 is the same photo as the official worn shot
    "vrun_totalivory": [(_S, 23), (_S, 24), (_S, 25)],
    "trailope_deeplake": [(_W, 35), (_W, 34)],  # Marketing row 333 is the same photo as W35
    "trailopewp_brownblack": [(_L, 51), (_L, 50), (_L, 57)],
    "scramkey_black": [(_V, 297), (_X, "s300"), (_W, 17), (_W, 16)],
    "vtrek_blackblack": [(_W, 13)],
    "spidrwalk_brownblack": [(_L, 30), (_L, 38)],
    "spidrwalk_totalblack": [(_G, 94)],
    "breezandal_black": [(_W, 43)],
    "breezandal_ivorygreen": [(_W, 21), (_W, 19), (_W, 24)],
    "valpha_black": [(_W, 14)],
    "groundsplayls_ivorydeeplake": [(_V, 124)],  # V122 = the official worn shot, G81 = V124
    "vsoul_babyblue": [(_W, 50)],  # W51 is a tighter crop of W50
    "vsoul_black": [(_W, 15), (_W, 12), (_G, 100)],
    "vsoul_limegreen": [(_S, 19), (_S, 18), (_S, 17)],
    "vsoul_silver": [(_D, 179), (_D, 178), (_W, 11)],
    # Drive "VFF_2024/PIC/KSOEVO" shoot (men's all-black pair)
    "vsoul_purple": [(_V, 255), (_V, 254)],
    "spidrwalk_limegreen": [(_V, 155), (_V, 156)],
    "ksoevo_black": [(_D, 164), (_D, 162), (_W, 4)],  # W4 confirmed as KSO EVO Black by Keisuke 2026-12-29
    "graspifier_ivoryfuchsia": [(_S, 2), (_S, 3), (_S, 0)],
}


def ordered(cid, gallery):
    """Gallery sources in the shared order, and how many worn photos end it."""
    tags = ORDER.get(cid)
    if not tags:
        return gallery[:5], 0
    assert len(tags) <= len(gallery), cid
    pairs = [(k, s) for k, s in zip(tags, gallery) if k != "-"]
    pairs.sort(key=lambda p: KINDS.index(p[0]))  # stable: keeps manifest order within a kind
    pack = [s for k, s in pairs if k != "W"]
    worn = [s for k, s in pairs if k == "W"] + [f(i) for f, i in WORN.get(cid, [])]
    return pack + worn, len(worn)


def fetch(url):
    """GET an image; the CDN can answer 202 + JSON while it renders a size, so retry."""
    for attempt in range(6):
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 Chrome/130"})
        data = urllib.request.urlopen(req, timeout=60).read()
        try:
            Image.open(io.BytesIO(data)).verify()
            return data
        except Exception:
            time.sleep(3 * (attempt + 1))
    raise ValueError("not an image: " + url)


def load(src):
    """Return a PIL image for a source string, caching remote and zipped files."""
    if src.startswith("poster:"):
        return Image.open(POSTER).convert("RGB").crop(tuple(int(v) for v in src[8:-1].split(",")))
    if src.startswith("legacy:"):
        return Image.open(LEGACY / src[7:])
    if src.startswith("file:"):
        return Image.open(RAW / src[5:])
    if src.startswith("aw:"):
        return Image.open(AW / src[3:].replace("\\", "/"))
    ext = src.split("?")[0].rsplit(".", 1)[-1]
    cache = RAW / f"{hashlib.sha1(src.encode()).hexdigest()[:16]}.{ext}"
    if not cache.exists() or cache.stat().st_size < 1000:
        if src.startswith("zip:"):
            z, n = src[4:].split("::")
            with zipfile.ZipFile(ZIPS / z) as f:
                cache.write_bytes(f.read(n))
        else:
            cache.write_bytes(fetch(src))
    return Image.open(cache)


def label(mask):
    """4-connected components via run-length union-find. Returns (labels, sizes)."""
    h, w = mask.shape
    parent, runs, prev = [], [], []

    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a

    for y in range(h):
        d = np.diff(np.concatenate(([0], mask[y].astype(np.int8), [0])))
        cur, j = [], 0
        for s, e in zip(np.flatnonzero(d == 1).tolist(), np.flatnonzero(d == -1).tolist()):
            i = len(parent)
            parent.append(i)
            while j < len(prev) and prev[j][1] <= s:
                j += 1
            k = j
            while k < len(prev) and prev[k][0] < e:
                parent[find(prev[k][2])] = find(i)
                k += 1
            cur.append((s, e, i))
            runs.append((y, s, e, i))
        prev = cur
    lab = np.zeros((h, w), np.int32)
    ids = {}
    for y, s, e, i in runs:
        lab[y, s:e] = ids.setdefault(find(i), len(ids) + 1)
    return lab, np.bincount(lab.ravel(), minlength=len(ids) + 1)


def morph(mask, filt):
    return np.array(Image.fromarray((mask * 255).astype(np.uint8)).filter(filt)) > 127


def cutout(im, thr=7, hole_thr=4, shadow_lum=105, shadow_step=255, shadow_run=12, hole_area=0.0004, light_bg=None):
    """Remove a near-uniform light background. Returns RGBA."""
    im = im.convert("RGBA")
    flat = Image.new("RGBA", im.size, (243, 243, 243, 255))
    flat.alpha_composite(im)
    a = np.asarray(flat.convert("RGB")).astype(np.float32)
    h, w, _ = a.shape
    edge = max(2, w // 100)
    border = np.concatenate([a[:edge].reshape(-1, 3), a[:, :edge].reshape(-1, 3), a[:, -edge:].reshape(-1, 3)])
    bg = np.median(border, axis=0)
    dist = np.abs(a - bg).max(axis=2)
    chroma = a.max(axis=2) - a.min(axis=2)
    lum = a.mean(axis=2)

    # outer background = bg-like pixels connected to the frame
    lab, _ = label(np.pad(dist <= thr, 1, constant_values=True))
    outer = (lab == lab[0, 0])[1:-1, 1:-1]
    rows = np.flatnonzero((~outer).sum(axis=1) > w * 0.01)
    if light_bg:
        # photo with an uneven grey backdrop: any neutral light pixel joined to the frame
        cand = outer | ((chroma <= 18) & (lum >= light_bg))
    else:
        # soft contact shadow: walk each column upwards from the frame through smooth,
        # greyish pixels until the sharp edge of the sole (lowest part of the shoe only)
        soft_lum = np.array(Image.fromarray(lum.astype(np.uint8)).filter(ImageFilter.GaussianBlur(1)), np.float32)
        step = np.abs(np.diff(soft_lum, axis=0, prepend=soft_lum[:1]))
        top = int(rows[-1] - 0.16 * (rows[-1] - rows[0]))
        ok = outer | ((chroma <= 24) & (lum >= shadow_lum) & (step <= shadow_step))
        ok[:top] = False
        cand = outer | np.logical_and.accumulate(ok[::-1], axis=0)[::-1]
    lab, _ = label(np.pad(cand, 1, constant_values=True))
    outer = (lab == lab[0, 0])[1:-1, 1:-1]
    if shadow_run and not light_bg and len(rows):
        # leftover shadow streaks: light grey pixels below the lowest solid run of sole
        shade = (chroma <= 24) & (lum >= shadow_lum)
        solid = ~outer & ~shade
        count = np.cumsum(np.pad(solid, ((1, 0), (0, 0))), axis=0, dtype=np.int32)
        run = (count[shadow_run:] - count[:-shadow_run]) == shadow_run  # run starting at row y
        lowest = np.where(run.any(axis=0), run.shape[0] - 1 - np.argmax(run[::-1], axis=0) + shadow_run - 1, -1)
        yy = np.arange(h)[:, None]
        low = yy >= int(rows[-1] - 0.16 * (rows[-1] - rows[0]))
        outer = outer | (low & shade & (yy > lowest))
    # see-through openings (straps, loops): enclosed patches that are exactly bg
    lab, size = label((dist <= hole_thr) & ~outer)
    big = size > max(30, hole_area * w * h)
    big[0] = False
    fg = ~(outer | big[lab])
    lab, size = label(fg)
    size[0] = 0
    keep = size > 0.01 * size.max()
    fg = keep[lab]

    # feather a 1-2px rim and remove the light halo from it
    core = morph(fg, ImageFilter.MinFilter(3))
    soft = np.array(Image.fromarray((core * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))) / 255.0
    inner = morph(core, ImageFilter.MinFilter(5))
    rim = fg & ~inner
    est = np.clip(dist / 60.0, 0.35, 1.0)
    alpha = np.where(rim, np.minimum(soft, est), soft)
    alpha[inner] = 1.0
    un = np.clip(alpha, 0.35, 1.0)[..., None]
    rgb = np.where(rim[..., None], np.clip((a - bg * (1 - un)) / un, 0, 255), a)
    rgb[alpha == 0] = 0
    return Image.fromarray(np.dstack([rgb, alpha * 255]).round().astype(np.uint8))


def trim(im):
    """Crop to pixels with visible alpha."""
    return im.crop(im.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox())


def place(shoe, max_h=None):
    """Put a trimmed cutout on the canvas: width SHOE_W, centred, fixed baseline."""
    w, h = SHOE_W, round(shoe.height * SHOE_W / shoe.width)
    if max_h and h > max_h:
        w, h = round(shoe.width * max_h / shoe.height), max_h
    big = shoe.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")
    arr = np.array(big)
    arr[arr[..., 3] < 8] = 0
    big = Image.fromarray(arr)
    canvas = Image.new("RGBA", (CANVAS_W, CANVAS_H))
    canvas.paste(big, ((CANVAS_W - w) // 2, CANVAS_H - BOTTOM_GAP - h))
    return canvas


def save_png(im, path):
    arr = np.array(im)
    for step in (1, 2, 4, 6, 8, 12, 16):
        out = arr.copy()
        out[..., :3] = np.minimum((out[..., :3].astype(np.uint16) + step // 2) // step * step, 255)
        buf = io.BytesIO()
        Image.fromarray(out).save(buf, "PNG", optimize=True)
        if buf.tell() <= MAX_BYTES:
            break
    path.write_bytes(buf.getvalue())


def front_shoe(cut):
    """Lower (front) shoe of a two-shoe pack shot, or everything if they touch."""
    fg = np.array(cut.getchannel("A")) > 60
    lab, size = label(fg)
    size[0] = 0
    parts = [i for i in np.flatnonzero(size > 0.2 * size.max())]
    if len(parts) < 2:
        return cut
    best = max(parts, key=lambda i: np.nonzero(lab == i)[0].mean())
    arr = np.array(cut)
    arr[~morph(lab == best, ImageFilter.MaxFilter(3))] = 0
    return Image.fromarray(arr)


# per-id overrides of cutout() settings
TUNE = {
    "vrun_blackblue": dict(thr=22, hole_thr=8),
    "vsoul_fuchsia": dict(thr=22, hole_thr=12),
    "vsoul_limegreen": dict(thr=22, hole_thr=12),
    "vtrek_militarydarkgray": dict(shadow_run=0, shadow_lum=190),
    "breezandal_ivorygreen": dict(thr=3, hole_thr=1, hole_area=0.0015),
    "vsoul_silver": dict(shadow_run=0, thr=4, hole_thr=2, shadow_lum=150, shadow_step=4),
    "vrun_totalivory": dict(shadow_run=0, thr=5, hole_thr=2, shadow_lum=150, shadow_step=4),
    "vsoul_babyblue": dict(shadow_run=0, thr=5, hole_thr=3, shadow_lum=130, shadow_step=5),
    "graspifier_ivoryfuchsia": dict(shadow_step=5),
    "vrun_dustypink": dict(shadow_lum=15),
}

DARK_SPECKS = {"vrun_dustypink"}


def gallery_frame(src, size=1200):
    im = load(src).convert("RGBA")
    flat = Image.new("RGB", im.size, "white")
    flat.paste(im, (0, 0), im)
    flat.thumbnail((size, size), Image.LANCZOS)
    return flat


def build(cid, spec, side_only=False):
    gallery, worn = ordered(cid, spec["gallery"])
    entry = {"side": None, "side_source": "", "side_quality": spec["quality"], "gallery": [], "worn": worn, "notes": spec.get("notes", "")}
    side = ROOT / "public/img/side" / f"{cid}.png"
    side.unlink(missing_ok=True)
    if spec["side"]:
        kw = TUNE.get(cid, {})
        im = load(spec["side"])
        if spec["side"].startswith("poster:"):
            im = im.resize((im.width * 3, im.height * 3), Image.LANCZOS)
        im.thumbnail((2000, 2500), Image.LANCZOS)
        cut = cutout(im, **kw)
        if cid in DARK_SPECKS:
            # small source with a hard contact shadow: drop neutral dark crumbs left along the sole line
            a = np.array(cut)
            rgb = a[..., :3].astype(np.int16)
            ys = np.flatnonzero((a[..., 3] > 24).any(axis=1))
            low = np.arange(a.shape[0])[:, None] > ys[0] + 0.8 * (ys[-1] - ys[0])
            a[low & (rgb.mean(axis=2) < 125) & (rgb.max(axis=2) - rgb.min(axis=2) < 30), 3] = 0
            cut = Image.fromarray(a)
        save_png(place(trim(cut)), side)
        entry["side"] = f"img/side/{cid}.png"
        entry["side_source"] = spec["side"].split("?")[0]
    done = sorted((ROOT / "public/img/gallery").glob(f"{cid}_*.webp"))
    if side_only and len(done) == len(gallery):
        entry["gallery"] = [f"img/gallery/{cid}_{n}.webp" for n in range(1, len(gallery) + 1)]
        gallery = []
        done = []
    for old in done:
        old.unlink()
    total = len(gallery)
    for n, src in enumerate(gallery, 1):
        name = f"{cid}_{n}.webp"
        gallery_frame(src, 1000 if n > total - worn else 1200).save(ROOT / "public/img/gallery" / name, "WEBP", quality=80, method=6)
        entry["gallery"].append(f"img/gallery/{name}")
    if spec.get("fallback"):
        im = load(spec["fallback"]).convert("RGBA")
        if im.width < 900:
            im = im.resize((900, round(im.height * 900 / im.width)), Image.LANCZOS)
        shoe = front_shoe(cutout(im, thr=5, hole_thr=2, shadow_run=0, shadow_lum=256))
        alpha = shoe.getchannel("A").filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1))
        shoe.putalpha(alpha)  # drop the light fringe left by upscaling
        shoe = trim(shoe)
        save_png(place(shoe, max_h=560), ROOT / "public/img/fallback" / f"{cid}.png")
        entry["fallback"] = f"img/fallback/{cid}.png"
        entry["side_source"] = "none (fallback from " + spec["fallback"] + ")"
    return entry


def contact_sheets(images):
    cell_w, cell_h, cols = 400, 270, 4
    sheets = []
    for bg in ((128, 128, 128), (255, 255, 255)):
        sheet = Image.new("RGB", (cols * cell_w, -(-len(images) // cols) * cell_h), bg)
        d = ImageDraw.Draw(sheet)
        for i, (cid, e) in enumerate(images.items()):
            x, y = i % cols * cell_w, i // cols * cell_h
            rel = e["side"] or e.get("fallback")
            if rel:
                im = Image.open(ROOT / "public" / rel).convert("RGBA").resize((cell_w, 250), Image.LANCZOS)
                sheet.paste(im, (x, y + 18), im)
            tag = cid + f"  [{e['side_quality']}{'' if e['side'] else ', FALLBACK'}]"
            d.rectangle((x, y, x + cell_w - 1, y + 16), fill=(0, 0, 0))
            d.text((x + 4, y + 3), tag, fill=(255, 255, 0))
            d.rectangle((x, y, x + cell_w - 1, y + cell_h - 1), outline=(200, 0, 0))
        sheets.append(sheet)
    sheets[0].save(ROOT / "sources/contact_sheet.jpg", quality=88)
    sheets[1].save(ROOT / "sources/contact_sheet_white.jpg", quality=88)


def check(images):
    """(a) canvas size, (b) equal alpha bbox width and baseline, (c) clear corners."""
    bad, widths, bottoms, heights, sizes = [], set(), set(), {}, []
    for cid, e in images.items():
        if not e["side"]:
            continue
        p = ROOT / "public" / e["side"]
        im = Image.open(p)
        al = im.convert("RGBA").getchannel("A")
        l, t, r, b = al.point(lambda v: 255 if v > 24 else 0).getbbox()
        widths.add(r - l)
        bottoms.add(CANVAS_H - b)
        heights[cid] = b - t
        sizes.append(p.stat().st_size)
        corners = [al.getpixel(c) for c in ((0, 0), (CANVAS_W - 1, 0), (0, CANVAS_H - 1), (CANVAS_W - 1, CANVAS_H - 1))]
        if im.size != (CANVAS_W, CANVAS_H) or any(corners) or abs(r - l - SHOE_W) > 2 or abs(l - (CANVAS_W - r)) > 3:
            bad.append((cid, im.size, (l, t, r, b), corners))
    print(f"side files: {len(sizes)} / {len(images)}")
    print(f"bbox widths: {sorted(widths)}  bottom gaps: {sorted(bottoms)}")
    print(f"height range: {min(heights.values())}-{max(heights.values())}  max file: {max(sizes)} bytes")
    print(f"failures: {bad}")


def run(job):
    cid, side_only = job
    try:
        return cid, build(cid, manifest()[cid], side_only), None
    except Exception as e:  # keep going, report at the end
        return cid, None, f"{type(e).__name__}: {e}"


def main(args):
    side_only = "--side-only" in args
    ids = [a for a in args if a != "--side-only"]
    for d in ("public/img/side", "public/img/gallery", "public/img/fallback", "sources/img_raw"):
        (ROOT / d).mkdir(parents=True, exist_ok=True)
    wanted = [c["id"] for c in json.loads((ROOT / "data/colours_needed.json").read_text(encoding="utf-8"))]
    specs = manifest()
    assert set(specs) == set(wanted), set(specs) ^ set(wanted)
    out = ROOT / "data/images.json"
    images = json.loads(out.read_text(encoding="utf-8")) if out.exists() else {}
    failed = []
    with ProcessPoolExecutor(6) as pool:
        for cid, entry, err in pool.map(run, [(c, side_only) for c in ids or wanted]):
            if err:
                failed.append((cid, err))
            else:
                images[cid] = entry
    images = {k: images[k] for k in wanted if k in images}
    out.write_text(json.dumps(images, ensure_ascii=False, indent=1), encoding="utf-8")
    print("build errors:", failed)
    check(images)
    contact_sheets(images)


if __name__ == "__main__":
    main(sys.argv[1:])
