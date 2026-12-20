#!/usr/bin/env python3
"""Build the prototype, load it in headless Chrome with ?selftest=1, pass only if pre#selftest starts with the pass marker."""
import pathlib
import subprocess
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


def main():
    subprocess.run([sys.executable, str(root / "prototype" / "build.py")], check=True, cwd=root)
    page = root / "prototype" / "dist" / "index.html"
    r = subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--virtual-time-budget=10000",
                        "--dump-dom", f"file://{page}?selftest=1"], capture_output=True, text=True, timeout=120)
    p = Pre()
    p.feed(r.stdout)
    text = "".join(p.text).strip()
    if not p.found or not text:
        print("FAIL: pre#selftest missing or empty", r.stderr[-500:])
        return 1
    print(text)
    return 0 if text.startswith(MARK) else 1


if __name__ == "__main__":
    sys.exit(main())
