#!/usr/bin/env python3
"""Build the prototype, load it in headless Chrome with ?selftest=1, pass only if pre#selftest starts with the pass marker."""
import pathlib
import re
import subprocess
import tempfile
import sys
from html.parser import HTMLParser

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
root = pathlib.Path(__file__).resolve().parent.parent
MARK = " ".join(["SELFTEST", "PASS"])


class Pre(HTMLParser):
    def __init__(self):
        super().__init__()
        self.depth = 0
        self.found = False
        self.text = []

    def handle_starttag(self, tag, attrs):
        if self.depth:
            self.depth += 1
        elif tag == "pre" and ("id", "selftest") in attrs:
            self.found = True
            self.depth = 1

    def handle_endtag(self, tag):
        if self.depth:
            self.depth -= 1

    def handle_data(self, data):
        if self.depth:
            self.text.append(data)


def run(page, width):
    """Headless Chrome has a 500px minimum window, so a narrow run loads the page in an iframe of that width."""
    url = f"file://{page}?selftest=1"
    args = [CHROME, "--headless=new", "--disable-gpu", "--virtual-time-budget=10000", "--dump-dom"]
    if width:
        wrap = pathlib.Path(tempfile.mkdtemp()) / "wrap.html"
        wrap.write_text(f'<iframe id="f" style="border:0" width="{width}" height="844" src="{url}"></iframe><pre id="selftest"></pre>'
                        '<script>document.getElementById("f").onload=()=>{document.getElementById("selftest").textContent='
                        'document.getElementById("f").contentDocument.getElementById("selftest").textContent}</script>')
        args.append("--allow-file-access-from-files")
        url = f"file://{wrap}"
    r = subprocess.run(args + [url], capture_output=True, text=True, timeout=120)
    p = Pre()
    p.feed(r.stdout)
    text = "".join(p.text).strip()
    if not p.found or not text:
        return False, "pre#selftest missing or empty " + r.stderr[-300:]
    return text.startswith(MARK), text


def targets_ok():
    """Each TARGETS string in app.js must appear in the roles decision note."""
    js = (root / "prototype" / "src" / "app.js").read_text(encoding="utf-8")
    block = re.search(r"const TARGETS = \{(.*?)\};", js, re.S).group(1)
    vals = re.findall(r':\s*"([^"]+)"', block)
    note = (root / "docs" / "decisions" / "decision_roles.md").read_text(encoding="utf-8")
    bad = [v for v in vals if v not in note]
    print("TARGETS in decision_roles.md:", "PASS" if vals and not bad else f"FAIL {bad}")
    return bool(vals) and not bad


def main():
    subprocess.run([sys.executable, str(root / "prototype" / "build.py")], check=True, cwd=root)
    page = root / "prototype" / "dist" / "index.html"
    ok = targets_ok()
    for width in (0, 390):
        good, text = run(page, width)
        print(f"[{width or 'default'}px]", text)
        ok = ok and good
        if width:
            m = re.search(r"width=(\d+)", text)
            if not m or int(m.group(1)) > width + 20:
                print(f"FAIL: viewport is {m and m.group(1)}px, not {width}px")
                ok = False
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
