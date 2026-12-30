"""Adapt the archive copy only. Keep the web lesson and validation intact."""
from pathlib import Path

path = Path("bench.js")
source = path.read_text()
start = source.index('$("#download").onclick =')
end = source.index("\ndraw();", start)
bridge = """
window.trialExport = () => JSON.stringify(data);
window.trialImport = encoded => {
  try {
    const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    const raw = new TextDecoder("utf-8", {fatal: true}).decode(bytes);
    validate(JSON.parse(raw));
    if (!confirm("この回路を読み込みますか？")) return;
    restore(raw);
    storage.close();
  } catch {
    alert("読み込めない回路です");
  }
};
$("#download").onclick = () => { location.href = "/export"; };
$("#upload").onclick = () => { location.href = "/import"; };
"""
path.write_text(source[:start] + bridge + source[end:])
