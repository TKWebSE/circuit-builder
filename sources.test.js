import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {sources} from "./sources.js";

test("all six lesson entry points expose offline evidence and HTTPS links", () => {
  for (const page of ["bench","controller","cartridge","handheld","systems","catalog"]) {
    const topic = page === "bench" ? "board" : page;
    const script = readFileSync(page+".js", "utf8");
    assert.ok(script.includes('installSources("'+topic+'")'));
    assert.ok(sources[topic].length);
    for (const [name, href, claim] of sources[topic]) {
      assert.equal(new URL(href).protocol, "https:");
      assert.ok(name && claim);
    }
  }
  assert.ok(sources.board.some(([, , text]) => text.includes("14.9") && text.includes("21.2")));
});
