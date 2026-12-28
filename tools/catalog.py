"""Rebuild from a local copy of the pinned library.json and selected STL files.
Usage: python3 tools/catalog.py /path/to/source (from repository root).
"""
import hashlib
import json
import struct
import sys
from pathlib import Path

ROOT = Path("assets/sin1")
SOURCE = Path(sys.argv[1])
PIN = "40c7296051fd1ee626f991acef19d4bb45092a8c"
HASHES = {
    "STL/ss12d01g4.stl": "cb523e7e07e310eeae87151127fdcbc8bdc0baab0b1f0dae87c416a29f5ed659",
    "STL/thbp07.stl": "905c50e736343ca0d48145bec79d462ad651bd1ecd04fec99e8685457e9fff5e",
    "STL/st005g.stl": "d84eca40267660c69180194031a99a80c5e3b34e9d7a357bab1388bd05bd22ac",
    "STL/aqm0802a.stl": "bd542b6f2d39e5790324c881c2ca5a3fd2efa198e1d5eb670cede96c287d0514"
}
SELECTED = {Path(path).stem for path in HASHES}


def digest(data):
    return {"bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}


def convert(path):
    raw = (SOURCE / path).read_bytes()
    if digest(raw)["sha256"] != HASHES[path]:
        raise ValueError(path)
    count, = struct.unpack_from("<I", raw, 80)
    if not count or len(raw) != 84 + count * 50:
        raise ValueError(path)
    # Right-handed Z-up mm -> Y-up metres. Retain face boundaries for flat shading.
    coords = []
    for face in range(count):
        for i in range(3):
            x, y, z = struct.unpack_from("<3f", raw, 96 + 50 * face + i * 12)
            coords.append((x / 1000, z / 1000, -y / 1000))
    binary = b"".join(struct.pack("<3f", *v) for v in coords)
    axes = list(zip(*struct.iter_unpack("<3f", binary)))
    lo, hi = list(map(min, axes)), list(map(max, axes))
    gltf = {
        "asset": {"version": "2.0", "copyright": "sin1's studio / CC BY 4.0"},
        "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0}],
        "meshes": [{"primitives": [{"attributes": {"POSITION": 0}}]}],
        "buffers": [{"byteLength": len(binary)}],
        "bufferViews": [{"buffer": 0, "byteLength": len(binary), "target": 34962}],
        "accessors": [{"bufferView": 0, "componentType": 5126, "count": len(coords),
                       "type": "VEC3", "min": lo, "max": hi}],
    }
    header = json.dumps(gltf, allow_nan=False).encode()
    header += b" " * (-len(header) % 4)
    result = (struct.pack("<4sIII4s", b"glTF", 2, 28 + len(header) + len(binary),
                          len(header), b"JSON") + header +
              struct.pack("<I4s", len(binary), b"BIN\0") + binary)
    filename = Path(path).stem + ".glb"
    (ROOT / filename).write_bytes(result)
    return {"source": path, "original": digest(raw), "file": filename, "converted": digest(result),
            "triangles": count, "xyz_mm": [round((b-a)*1000, 4) for a,b in zip(lo,hi)]}


raw = (SOURCE / "データ/library.json").read_bytes()
if digest(raw)["sha256"] != "587e8c1a2957d54475ba869aeb84a96ac10cca14e28512b12f8da28c5ddd24f5":
    raise ValueError("unexpected upstream metadata")
library = json.loads(raw)
assert library["version"] == "1.12.1" and library["license"] == "CC BY 4.0"
catalog = {k: library[k] for k in ("name","version","license","license_url","credit","grades","units")}
catalog.update(commit=PIN, url="https://github.com/sin1n24/electronic-parts-3d/tree/"+PIN+"/",
               source=digest(raw), changes="分類・寸法などを抜粋。選択したSTLをGLBに変換（mm→m、Z上→Y上）。",
               parts=[])
for p in library["parts"]:
    item = {k:p[k] for k in ("id","title","category","mpn","grade","grade_reason")}
    item["codes"] = [a["code"] for a in p["akizuki"]]
    item["dimensions"] = [[d["variant"], d["name"], d["model"]] for d in p["dimensions"]]
    item["step"], item["stl"] = p["files"]["step"], p["files"]["stl"]
    if p["id"] in SELECTED:
        item["preview"] = convert(item["stl"][0])
    catalog["parts"].append(item)
assert len(catalog["parts"]) == 216
(ROOT / "catalog.json").write_text(json.dumps(catalog, ensure_ascii=False, allow_nan=False,
                                            separators=(",",":")), encoding="utf8")
