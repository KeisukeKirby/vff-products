"""Export the hero photo pairs (public/img/hero/<set>-l.jpg / -r.jpg) and a candidate sheet.

Sources are local marketing folders (not in the repository); the index files
sources/hero_*.txt map the numbers used below to file names.
Run: python -I -X utf8 tools/build_hero.py
"""
import io, json, os, shutil, zipfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
AW = Path.home() / "Downloads/AW"
rd = lambda f: [l.split("\t") for l in (ROOT / "sources" / f).read_text(encoding="utf-8").splitlines()]
scene = {int(r[0]): r[1] for r in rd("hero_scene.txt")}
more = {int(r[0]): (r[1], r[2]) for r in rd("hero_more.txt")}
life = {int(r[0]): r[1] for r in rd("hero_all.txt")}
z2 = zipfile.ZipFile(AW / "Media/Product Image/OneDrive_2026-06-16 (1).zip")
z1 = zipfile.ZipFile(AW / "Media/Product Image/OneDrive_2026-06-16.zip")


def S(i):  # gym / running scene shots, high resolution when the zip has it
    n = scene[i]
    base = n.split("/")[-1].rsplit(".", 1)[0]
    hi = [m for m in z2.namelist() if "HIGH RESOLUTION" in m and m.split("/")[-1].rsplit(".", 1)[0] == base]
    return Image.open(io.BytesIO(z2.read(hi[0] if hi else n)))


def M(i):  # still life + Instagram artwork
    k, n = more[i]
    return Image.open(io.BytesIO(z1.read(n))) if k == "zip1" else Image.open(AW / n)


def L(i):  # outdoor lifestyle
    return Image.open(AW / "Product Lineup/New Outdoor and Running lifestyle Assets" / life[i])


# set -> [(loader, index, model / colour, focal point x%, y%)] for left and right
SETS = {
    "a": [(S, 55, "V-Run Fig/Ivory/A.Green", 50, 80), (L, 45, "Trailope", 50, 78)],
    "b": [(S, 18, "V-Soul Lime Green", 50, 75), (M, 81, "Groundsplay LS Ivory/Deep Lake", 50, 80)],
    "c": [(L, 29, "Spidrwalk Brown/Black", 50, 45), (L, 19, "Scramkey", 50, 60)],
    "d": [(S, 2, "Graspifier Ivory/Fuchsia", 12, 85), (M, 0, "KSO EVO Deep Lake/Black", 50, 45)],
    "e": [(S, 55, "V-Run Fig/Ivory/A.Green", 50, 80), (M, 81, "Groundsplay LS Ivory/Deep Lake", 50, 80)],
    "f": [(L, 29, "Spidrwalk Brown/Black", 50, 45), (S, 24, "V-Run Total Ivory", 50, 75)],
    "g": [(S, 43, "V-Run Total Black", 50, 75), (S, 17, "V-Soul Lime Green", 50, 80)],
    "h": [(S, 25, "V-Run Total Ivory", 50, 75), (M, 14, "Spidrwalk Fuchsia", 50, 50)],
    "i": [(S, 60, "V-Run Fig/Ivory/A.Green", 40, 50), (M, 4, "Scramkey Deep Lake/Black", 50, 50)],
    "j": [(M, 95, "Trailope WP Brown/Black", 50, 55), (S, 58, "V-Run Fig/Ivory/A.Green", 50, 80)],
    "k": [(S, 5, "Groundsplay", 50, 85), (S, 1, "Graspifier Ivory/Fuchsia", 50, 25)],
    "l": [(S, 19, "V-Soul Lime Green", 50, 80), (M, 0, "KSO EVO Deep Lake/Black", 50, 45)],
    "m": [(L, 34, "Spidrwalk Brown/Black", 50, 40), (L, 50, "Trailope", 55, 60)],
    "n": [(S, 32, "V-Run Total Black", 50, 80), (S, 23, "V-Run Total Ivory", 50, 75)],
}


# Right-hand candidates shown next to the left photo of set "g" (keys g1, g2, …)
# Only worn-shoe photos in colours that are in stock (check src/data/stock.json).
G_RIGHT = [
    (7, L, 51, "Trailope WP Brown/Black", 50, 70),
    (8, L, 50, "Trailope WP Brown/Black", 60, 55),
    (14, L, 49, "Trailope WP Brown/Black", 50, 60),
    (15, L, 52, "Trailope WP Brown/Black", 50, 75),
    (16, L, 57, "Trailope WP Brown/Black", 60, 30),
    (17, L, 30, "Spidrwalk Brown/Black", 50, 40),
    (19, L, 38, "Spidrwalk Brown/Black", 50, 65),
    (20, M, 82, "Groundsplay LS Ivory/Deep Lake", 50, 70),
    (21, S, 19, "V-Soul Lime Green", 50, 80),
    (22, S, 15, "V-Soul Lime Green", 50, 80),
    (23, M, 100, "V-Soul Black", 50, 40),
    (24, S, 3, "Graspifier Ivory/Fuchsia", 50, 80),
    (25, S, 0, "Graspifier Ivory/Fuchsia", 50, 50),
]


CHOSEN = 8  # the right-hand candidate the owner picked
# Phone widths: where to look in each half of the chosen pair, and how far to zoom in
# Phone: each half is a tall narrow strip. Left is drawn at 80% height from the top so the front shoe sits above the buttons, with
# the ground colour filling the strip below it; right moves the
# airborne (right-foot) shoe down out from behind the text: zoom from the top, shift down, and fade
# the top edge into a sky-coloured background.
MAIN_MOBILE = [
    {"pos": "50% 50%", "zoom": 1, "origin": "50% 0%", "h": "80%", "fadeb": "30px", "bg": "linear-gradient(180deg, #828f9a 0%, #7f93a1 100%)"},
    {"pos": "83% 50%", "zoom": 1.1, "origin": "50% 0%", "shift": "86px", "bg": "linear-gradient(180deg, #2897c3 0%, #40a4ce 100%)", "fade": "150px"},
]


def main():
    out = ROOT / "public/img/hero"
    out.mkdir(parents=True, exist_ok=True)
    font = ImageFont.truetype("arial.ttf", 18)
    cols, cw, ch = 2, 900, 300
    rows = -(-len(SETS) // cols)
    sheet = Image.new("RGB", (cols * (cw + 20), rows * (ch + 40)), "white")
    d = ImageDraw.Draw(sheet)
    meta = {}
    for n, (k, pair) in enumerate(SETS.items()):
        x0, y0 = (n % cols) * (cw + 20), (n // cols) * (ch + 40)
        for side, (fn, i, label, fx, fy) in zip("lr", pair):
            im = ImageOps.exif_transpose(fn(i)).convert("RGB")
            im.thumbnail((1500, 1800), Image.LANCZOS)
            im.save(out / f"{k}-{side}.jpg", quality=80, optimize=True, progressive=True)
            half = ImageOps.fit(im, (cw // 2, ch), Image.LANCZOS, centering=(fx / 100, fy / 100))
            sheet.paste(half, (x0 + (0 if side == "l" else cw // 2), y0 + 30))
        d.text((x0 + 4, y0 + 5), f"{k.upper()}   {pair[0][2]}  |  {pair[1][2]}", fill="black", font=font)
        meta[k] = [[f"{k}-{s}", f"{p[3]}% {p[4]}%", p[2]] for s, p in zip("lr", pair)]
    sheet.save(ROOT / "sources/hero_split_candidates.jpg", quality=86)
    gl = SETS["g"][0]
    left = Image.open(out / "g-l.jpg")
    for old in out.glob('g[0-9]*-r.jpg'):
        old.unlink()
    rows = -(-len(G_RIGHT) // cols)
    sheet = Image.new("RGB", (cols * (cw + 20), rows * (ch + 40)), "white")
    d = ImageDraw.Draw(sheet)
    lhalf = ImageOps.fit(left, (cw // 2, ch), Image.LANCZOS, centering=(gl[3] / 100, gl[4] / 100))
    for pos, (n, fn, i, label, fx, fy) in enumerate(G_RIGHT):
        x0, y0 = (pos % cols) * (cw + 20), (pos // cols) * (ch + 40)
        im = ImageOps.exif_transpose(fn(i)).convert("RGB")
        im.thumbnail((1500, 1800), Image.LANCZOS)
        im.save(out / f"g{n}-r.jpg", quality=80, optimize=True, progressive=True)
        sheet.paste(lhalf, (x0, y0 + 30))
        sheet.paste(ImageOps.fit(im, (cw // 2, ch), Image.LANCZOS, centering=(fx / 100, fy / 100)), (x0 + cw // 2, y0 + 30))
        d.text((x0 + 4, y0 + 5), f"G{n}   {gl[2]}  |  {label}", fill="black", font=font)
        meta[f"g{n}"] = [["g-l", f"{gl[3]}% {gl[4]}%", gl[2]], [f"g{n}-r", f"{fx}% {fy}%", label]]
    sheet.save(ROOT / "sources/hero_g_right_candidates.jpg", quality=86)
    # The pair in use gets its own file names: candidate names were reused for
    # different photos, and browsers keep the old picture under the old name.
    for side, src in (("l", "g-l"), ("r", f"g{CHOSEN}-r")):
        shutil.copyfile(out / f"{src}.jpg", out / f"main-{side}.jpg")
    meta["main"] = [["main-l", meta[f"g{CHOSEN}"][0][1], meta[f"g{CHOSEN}"][0][2]], ["main-r", meta[f"g{CHOSEN}"][1][1], meta[f"g{CHOSEN}"][1][2]]]
    for half, mobile in zip(meta["main"], MAIN_MOBILE):
        if mobile:
            half.append(mobile)
    # Link preview (og:image): the V-Run Total Black photo, 1200x630
    og = ImageOps.fit(Image.open(out / "g-l.jpg"), (1200, 630), Image.LANCZOS, centering=(0.5, 0.95))
    og.save(ROOT / "public/img/og.jpg", quality=84, optimize=True, progressive=True)
    (ROOT / "src/data/hero.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
    print(len(SETS), "sets", sum(f.stat().st_size for f in out.glob("*.jpg")) // 1024, "KB")


if __name__ == "__main__":
    main()
