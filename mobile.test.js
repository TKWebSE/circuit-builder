import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";

execFileSync(process.platform === "win32" ? "python" : "python3", ["tools/mobile.py"]);
const generated = readFileSync("Circuit-Builder.html", "utf8");
for (const [format, newline] of [["LF", "\n"], ["CRLF", "\r\n"]]) {
test("offline inventory, routes and hashes: " + format, () => {
  const html = generated.replace(/\r?\n/g, newline);
  const [pages, assets] = JSON.parse(html.split("const [pages,assets]=")[1].split(/;\r?\nconst current/)[0]);
  assert.equal(Object.keys(pages).length, 7);
  assert.match(pages.index, /href="#catalog"/);
  assert.doesNotMatch(pages.index, /href="#catalog"[^>]*target=/);
  assert.match(pages.catalog, /href="#index"/);
  assert.match(pages.index, /id="exportFirst"/);
  assert.match(pages.credits, /CC BY 4.0/);
  for (const page of Object.values(pages)) {
    assert.doesNotMatch(page, /(?:src|href)="[a-z]+\.(?:js|css|html)"/);
  }
  const decode = path => Buffer.from(assets[path].split(",")[1], "base64");
  const core = JSON.parse(decode("assets/parts/manifest.json")).parts;
  const library = JSON.parse(decode("assets/sin1/catalog.json")).parts;
  assert.equal(core.length, 8);
  assert.equal(library.length, 216);
  const expected = [
    ...core.map(p => ["assets/parts/" + p.glb, p.glb_sha256]),
    ...library.filter(p => p.preview).map(({preview}) =>
      ["assets/sin1/" + preview.file, preview.converted.sha256]),
  ];
  assert.equal(Object.keys(assets).length, expected.length + 2);
  for (const [file, hash] of expected) {
    assert.equal(createHash("sha256").update(decode(file)).digest("hex"), hash);
  }
});
}

test("portable build contains the evidence ledger", () => {
  const { imports } = JSON.parse(generated.split('<script type="importmap">')[1].split('</script>')[0]);
  assert.equal(Buffer.from(imports.sources.split(",")[1],"base64").toString(),readFileSync("sources.js","utf8").replace(/\r\n/g,"\n"));
});

test("approved icons are available from the web and embedded offline", () => {
  const read = size => readFileSync("assets/icons/icon-" + size + ".png");
  const manifest = JSON.parse(readFileSync("app.webmanifest", "utf8"));
  for (const size of [32, 180, 192, 512]) {
    const png = read(size);
    assert.equal(png.readUInt32BE(16), size);
    assert.equal(png.readUInt32BE(20), size);
    if (size >= 192) {
      assert.ok(manifest.icons.some(icon => icon.sizes === size + "x" + size &&
        icon.src === "assets/icons/icon-" + size + ".png"));
    } else {
      assert.ok(generated.includes("data:image/png;base64," + png.toString("base64")));
    }
  }
  assert.doesNotMatch(generated, /assets\/icons\/|app\.webmanifest|favicon\.ico/);
});
