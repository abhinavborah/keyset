#!/usr/bin/env python3
"""Inline prototype/src and data/kestrel_data.json into prototype/dist/index.html. Run from repo root."""
import json
import pathlib

root = pathlib.Path(__file__).resolve().parent.parent
src = root / "prototype" / "src"
data = json.loads((root / "data" / "kestrel_data.json").read_text(encoding="utf-8"))

# "</" would end the inline script early.
data_js = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
html = (src / "index.html").read_text(encoding="utf-8")
for marker, body in (("/*CSS*/", (src / "style.css").read_text(encoding="utf-8")),
                     ("/*DATA*/", data_js),
                     ("/*JS*/", (src / "app.js").read_text(encoding="utf-8"))):
    assert html.count(marker) == 1, marker
    html = html.replace(marker, body)

out = root / "prototype" / "dist" / "index.html"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(html, encoding="utf-8")
print(f"wrote {out} ({len(html)} bytes)")
