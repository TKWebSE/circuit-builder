"""Package trusted local application files into one offline HTML document."""
import base64
import json
import re
from html import escape
from pathlib import Path

THREE = Path("node_modules/three")
OUTPUT = Path("Circuit-Builder.html")


def read(path):
    return Path(path).read_text(encoding="utf-8")


def encode(data):
    return base64.b64encode(data).decode("ascii")


def module(path):
    # Data URL modules need bare names for relative imports.
    source = read(path)
    for relative, alias in {
        "./three.core.js": "three-core",
        "../utils/BufferGeometryUtils.js": "geometry-utils",
        "./viewer.js": "viewer",
        "./model.js": "model",
        "./sources.js": "sources",
    }.items():
        source = re.sub(r"""(from\s+['"])""" + re.escape(relative) + r"""(['"])""",
                        r"\g<1>" + alias + r"\2", source)
    return "data:text/javascript;base64," + encode(source.encode())


imports = {
    "three": module(THREE / "build/three.module.js"),
    "three-core": module(THREE / "build/three.core.js"),
    "geometry-utils": module(THREE / "examples/jsm/utils/BufferGeometryUtils.js"),
}
for name in ("controls/OrbitControls.js", "loaders/GLTFLoader.js", "geometries/RoundedBoxGeometry.js"):
    imports["three/addons/" + name] = module(THREE / "examples/jsm" / name)
for name in ("sources", "viewer", "model", "bench", "catalog", "cartridge", "handheld", "systems", "controller"):
    imports[name] = module(name + ".js")

resources = {}
for directory, manifest in [("parts", "manifest.json"), ("sin1", "catalog.json")]:
    folder = Path("assets") / directory
    entries = json.loads(read(folder / manifest))["parts"]
    # Only embed assets explicitly selected in each licensed inventory.
    files = [p["glb"] if directory == "parts" else p["preview"]["file"]
             for p in entries if directory == "parts" or "preview" in p]
    for path in [folder / manifest, *(folder / name for name in files)]:
        mime = "application/json" if path.suffix == ".json" else "model/gltf-binary"
        resources[path.as_posix()] = "data:" + mime + ";base64," + encode(path.read_bytes())

# Embed shared icons once. Local files have no hosted manifest or sibling assets.
def png(size):
    return "data:image/png;base64," + encode(Path(f"assets/icons/icon-{size}.png").read_bytes())


favicon = png(32)
icons = (f'<link rel="icon" type="image/png" sizes="32x32" href="{favicon}">'
         f'<link rel="apple-touch-icon" href="{png(180)}">')
pages = {}
for name in ("index", "controller", "systems", "cartridge", "handheld", "catalog"):
    html = read(name + ".html").split('<script type="importmap">')[0]
    html = re.sub(r'<link rel="(?:icon|apple-touch-icon|manifest)"[^>]*>', '', html)
    html = html.replace('src="assets/icons/icon-32.png"', f'src="{favicon}"')
    html = re.sub(r'<link rel="stylesheet" href="lesson.css"\s*/?>',
                  lambda _: '<style>' + read("lesson.css") + '</style>', html)
    html = html.replace('href="./"', 'href="#index"')
    html = re.sub(r'href="(\w+)\.html"', r'href="#\1"', html)
    html = html.replace('href="assets/parts/manifest.json"', 'href="#credits"')
    pages[name] = re.sub(r"<!doctype html>\s*<html[^>]*>", "", html, flags=re.I)

credits = [read(THREE / "LICENSE"), read("assets/parts/README.md"),
           read("assets/parts/licenses/Adafruit-MIT.txt"), read("assets/parts/licenses/KiCad-license.md"),
           read("assets/parts/manifest.json")]
for step in sorted(Path("assets/parts/source").glob("*.step")):
    credits.append(step.name + "\n" + read(step).split("ENDSEC;")[0])
catalog = json.loads(read("assets/sin1/catalog.json"))
credits.extend(catalog[k] for k in ("credit", "license", "license_url", "url", "changes"))
pages["credits"] = '<meta charset="utf-8"><meta name="viewport" content="width=device-width"><a href="#index">作業台</a><pre style="white-space:pre-wrap;overflow-wrap:anywhere">' + escape("\n\n".join(credits)) + "</pre>"

payload = json.dumps([pages, resources], ensure_ascii=False).replace("<", r"\u003c")
boot = """
const current = location.hash.slice(1).split("?")[0];
const page = Object.hasOwn(pages, current) ? current : "index";
window.mobileAssets = assets;
window.addEventListener("hashchange", () => location.reload());
document.write(pages[page]);
if (page !== "credits") {
  const entry = page === "index" ? "bench" : page;
  document.write('<script type="module">import "' + entry + '"<\\/script>');
}
"""
OUTPUT.write_text('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' + icons + '<script type="importmap">' +
                  json.dumps({"imports": imports}) + '</script><script>const [pages,assets]=' +
                  payload + ';' + boot + '</script>', encoding="utf-8")
print(OUTPUT, OUTPUT.stat().st_size, "bytes")
