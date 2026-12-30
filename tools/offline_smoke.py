"""Exercise the actual download link, then test a detached offline copy."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
import os
import subprocess
import sys

from playwright.sync_api import expect, sync_playwright


def check_warnings(page, capture=None):
    import json
    page.locator("#files").tap()
    with page.expect_download() as saved:
        page.locator("#download").tap()
    circuit = json.loads(saved.value.path().read_text(encoding="utf-8"))
    for name, marker in [("power", "0.25 W超過"), ("reverse", "逆極性")]:
        for part in circuit["parts"]:
            if part["kind"] == "led":
                part["turn"] = 2 if name == "reverse" else 0
            if part["kind"] == "resistor":
                part["ohms"] = 100 if name == "power" else 470
        if not page.locator("#storage").is_visible():
            page.locator("#files").tap()
        with page.expect_file_chooser() as chooser:
            page.locator("#upload").tap()
        chooser.value.set_files({"name": "sample.json", "mimeType": "application/json",
                                 "buffer": json.dumps(circuit).encode()})
        status = page.locator("footer output")
        expect(status).to_contain_text(marker)
        for w, h in [(1280, 800), (390, 844), (320, 700)]:
            page.set_viewport_size({"width": w, "height": h})
            bounds = status.evaluate("""async o => {
                await document.fonts.ready;
                await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
                const text = document.createRange();
                text.selectNodeContents(o);
                const r = o.getBoundingClientRect();
                const lines = Array.from(text.getClientRects());
                return {
                    visible: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight,
                    fits: o.scrollWidth <= o.clientWidth && o.scrollHeight <= o.clientHeight,
                    pageFits: document.documentElement.scrollWidth <= innerWidth,
                    // Font metrics vary between runners. A single line is fine if it fits.
                    textFits: lines.length > 0 && lines.every(line =>
                        line.left >= r.left - 1 && line.right <= r.right + 1 &&
                        line.top >= r.top - 1 && line.bottom <= r.bottom + 1)
                };
            }""")
            assert all(bounds.values()), (name, w, bounds)
            if capture:
                capture(name + "-" + str(w), w, h)


def check(page, copy):
    with ThreadingHTTPServer(("127.0.0.1", 0), SimpleHTTPRequestHandler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            page.goto(f"http://127.0.0.1:{server.server_port}/")
            page.get_by_text("作業台へ", exact=True).tap()
            page.locator("#library").tap()
            with page.expect_download() as download:
                page.locator("#portable").tap()
            download.value.save_as(copy)
            assert copy.read_bytes() == Path("Circuit-Builder.html").read_bytes()
        finally:
            server.shutdown()

    page.context.set_offline(True)
    page.goto(copy.as_uri())
    expect(page.locator("footer output")).to_contain_text("14.9 mA", timeout=30000)
    if page.locator("#quests").is_visible():
        page.get_by_text("作業台へ", exact=True).tap()
    # Make the free build distinguishable from the completed exercise.
    page.get_by_role("button", name="● ON", exact=True).tap()
    expect(page.locator("footer output")).to_contain_text("開回路")
    page.locator("#openQuests").tap()
    page.locator("#practice").tap()
    expect(page.locator("#openQuests")).to_be_hidden()
    page.locator("#place").tap()
    expect(page.locator("#feedback")).to_contain_text("先に")
    page.locator("#pick").tap()
    page.locator("#place").tap()
    page.locator("#previous").tap()
    expect(page.locator("#goal")).to_contain_text("LED")
    page.locator("#finish").tap()
    expect(page.locator("footer output")).to_contain_text("開回路")
    page.locator("#openQuests").tap()
    page.locator("#practice").tap()
    for _ in range(4):
        page.locator("#pick").tap()
        page.locator("#place").press("Enter")
    for _ in range(4):
        page.locator("#actions button").first.tap()
        page.locator("#actions button").last.tap()
    expect(page.locator("footer output")).not_to_contain_text("14.9 mA")
    page.locator("#actions button").tap()
    expect(page.locator("#goal")).to_contain_text("点灯成功")
    expect(page.locator("footer output")).to_contain_text("14.9 mA")
    page.locator("#finish").tap()
    expect(page.locator("footer output")).to_contain_text("開回路")
    page.locator("#undo").tap()
    expect(page.locator("footer output")).to_contain_text("14.9 mA")
    assert page.evaluate("document.documentElement.scrollWidth <= 390")
    assert page.locator("main canvas").evaluate("c => !!c.getContext('webgl2')")
    page.get_by_role("button", name="教材の根拠と制約").tap()
    expect(page.locator("dialog[open]")).to_contain_text("470 Ω")
    page.locator("dialog[open] button").first.tap()
    page.locator("#library").tap()
    expect(page.locator("#book article svg")).to_have_count(8)
    page.locator('#book a[href="#catalog"]').tap()
    page.locator("#query").fill("112723")
    expect(page.locator("#status")).to_contain_text("8.8", timeout=30000)
    page.locator('header a[href="#index"]').tap()
    page.wait_for_url(copy.as_uri() + "#index")
    expect(page.locator("footer output")).to_contain_text("14.9 mA", timeout=30000)
    assert len(page.context.pages) == 1
    check_warnings(page)


if __name__ == "__main__":
    os.chdir(Path(__file__).resolve().parents[1])
    subprocess.run([sys.executable, "tools/mobile.py"], check=True)
    with TemporaryDirectory() as folder, sync_playwright() as driver:
        browser = driver.chromium.launch(
            executable_path=os.environ.get("CHROME_BIN"),
            args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
        )
        try:
            page = browser.new_page(viewport={"width": 390, "height": 844},
                                    is_mobile=True, has_touch=True)
            page.set_default_timeout(30000)
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)[:300]))
            check(page, Path(folder) / "offline.html")
            assert not errors, errors
            print("PASS: offline LED, 8 symbols, 3D search and return at 390px")
        finally:
            browser.close()
