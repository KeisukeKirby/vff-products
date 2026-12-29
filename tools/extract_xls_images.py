"""Extract embedded PNGs from a legacy .xls (BIFF8 in OLE2) using the stdlib only.

usage: python tools/extract_xls_images.py <file.xls> <out_dir>
The source file is only read.
"""
import struct
import sys
from pathlib import Path


def workbook_stream(data):
    ssize = 1 << struct.unpack_from("<H", data, 30)[0]
    nfat, dirstart = struct.unpack_from("<II", data, 44)
    difat = list(struct.unpack_from("<109I", data, 76))
    nxt, ndifat = struct.unpack_from("<II", data, 68)
    sector = lambda n: data[(n + 1) * ssize:(n + 2) * ssize]
    for _ in range(ndifat):
        vals = struct.unpack(f"<{ssize // 4}I", sector(nxt))
        difat += vals[:-1]
        nxt = vals[-1]
    fat = []
    for s in difat[:nfat]:
        fat += struct.unpack(f"<{ssize // 4}I", sector(s))

    def chain(start):
        out = []
        while start < 0xFFFFFFF0:
            out.append(sector(start))
            start = fat[start]
        return b"".join(out)

    directory = chain(dirstart)
    for off in range(0, len(directory), 128):
        e = directory[off:off + 128]
        n = struct.unpack_from("<H", e, 64)[0]
        if e[:max(n - 2, 0)].decode("utf-16le", "replace") in ("Workbook", "Book"):
            start, size = struct.unpack_from("<II", e, 116)
            return chain(start)[:size]
    raise SystemExit("no workbook stream")


def drawing_group(wb):
    pos, out, inside = 0, [], False
    while pos + 4 <= len(wb):
        rid, n = struct.unpack_from("<HH", wb, pos)
        body = wb[pos + 4:pos + 4 + n]
        pos += 4 + n
        if rid == 0x00EB or (rid == 0x003C and inside):
            out.append(body)
            inside = True
        else:
            inside = False
    return b"".join(out)


def main(src, out):
    blob = drawing_group(workbook_stream(Path(src).read_bytes()))
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    pos, i = 0, 0
    while (pos := blob.find(b"\x89PNG\r\n\x1a\n", pos)) >= 0:
        end = blob.find(b"IEND", pos) + 8
        (out / f"xls_{i:02d}.png").write_bytes(blob[pos:end])
        pos, i = end, i + 1
    print(i, "images")


if __name__ == "__main__":
    main(*sys.argv[1:3])
