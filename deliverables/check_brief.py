#!/usr/bin/env python3
"""Check deliverables/brief.typ and its rendered PDF text.

Usage: check_brief.py [--build] [--release]
  default    compile to a temp file, check the PDF text; no tracked file changes
  --build    also write deliverables/brief.pdf
  --release  also fail on the [link] placeholder and write PNGs for a human look
Needs the typst CLI and pdftotext.
"""
import re, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TYP = ROOT / "deliverables" / "brief.typ"
PDF = ROOT / "deliverables" / "brief.pdf"
FONTS = ROOT / "deliverables" / "fonts"
HEADINGS = ["Users", "Problem", "Solution", "Priorities", "Success", "Assumptions and open questions"]
AI_LINE = "AI use: I used Claude for research, mock data, drafting and the prototype code; the decisions are mine."
errors = []


def check(ok, msg):
    if not ok:
        errors.append(msg)


def flat(t):
    return re.sub(r"\s+", " ", t)


def has(num, text):  # bounded: "2 of 32" must not match "12 of 32", "8%" not "18.8%"
    return re.search(r"(?<![\d.])" + re.escape(num) + r"(?!\d)", text) is not None


src = TYP.read_text(encoding="utf-8")
tmp = Path(tempfile.mkdtemp()) / "brief.pdf"
r = subprocess.run(["typst", "compile", "--font-path", str(FONTS), str(TYP), str(tmp)], capture_output=True, text=True)
check(r.returncode == 0, "typst compile failed: " + r.stderr.strip()[:300])

pages, text = 0, ""
if tmp.exists():
    pages = len(re.findall(rb"/Type\s*/Page[^s]", tmp.read_bytes()))
    check(1 <= pages <= 2, f"page count {pages}, need at most 2")
    t = subprocess.run(["pdftotext", str(tmp), "-"], capture_output=True, text=True)
    check(t.returncode == 0, "pdftotext failed")
    text = t.stdout
    if "--build" in sys.argv and r.returncode == 0:
        PDF.write_bytes(tmp.read_bytes())

ft = flat(text)

# Everything below reads the rendered text, not the source, so comments cannot fake a pass.
found = re.findall(r"^\s*\d+ (\S.*)$", text, re.M)
found = [h for h in found if h in HEADINGS or re.fullmatch(r"[A-Z][A-Za-z ]+", h)]
check(found == HEADINGS, f"headings {found} != {HEADINGS}")
check(AI_LINE in ft, "AI-use line missing or changed in the PDF")
check(ft.rstrip().endswith("the decisions are mine."), "AI-use line is not last")

m = re.search(r"Solution(.*?)\n\s*\d Priorities", text, re.S)
sol = m.group(1) if m else ""
for rid in ("R-001", "R-002", "R-003", "R-004", "K-027"):
    check(rid in sol, f"{rid} not in the Solution text of the PDF")
low = ft.lower()
for w in ("bypass rate", "failure threshold", "quarterly", "claim"):
    check(w in low, f"words {w!r} missing from the PDF")

stats = (ROOT / "data" / "stats.md").read_text(encoding="utf-8")
ref = stats
for p in (ROOT / "docs" / "decisions").glob("*.md"):
    ref += "\n" + p.read_text(encoding="utf-8")
for pct in sorted(set(re.findall(r"\d+(?:\.\d+)?%", ft))):
    check(has(pct, ref), f"percentage {pct} not in stats.md or a decision note")
for n in sorted(set(re.findall(r"(?<![\d.])(\d+) of 32\b", ft))):
    check(has(f"{n} of 32", stats), f"'{n} of 32' not in stats.md")
for n in sorted(set(re.findall(r"\babout ([\d,]+)\b", ft))):
    check(has(n, stats) or has(n, ref), f"'about {n}' not in stats.md or a decision note")
check(has("roughly 600", ft) and "600" in ref, "the 600 key estimate is missing or untraced")

data = (ROOT / "data" / "kestrel_data.json").read_text(encoding="utf-8")
for ident in sorted(set(re.findall(r"\b[KR]-\d{3}\b", ft))):
    check(f'"{ident}"' in data, f"{ident} not in kestrel_data.json")
for name in ("Daniel Okafor", "Aisha Khan", "Arjun Mehta", "Marcus Reid"):
    check(name in ft, f"{name} missing from the PDF")
    check(name in data, f"{name} not in kestrel_data.json")

for bad in ("\u2014", "\u2013", "--"):
    check(bad not in src and bad not in text, f"forbidden dash {bad!r} in brief")

if "--release" in sys.argv:
    check("[link]" not in ft, "placeholder [link] still present")
    out = Path(tempfile.mkdtemp())
    subprocess.run(["typst", "compile", "--font-path", str(FONTS), str(TYP), str(out / "p{n}.png"), "--ppi", "80"], capture_output=True)
    print(f"Layout is not machine checked: look at the PNGs in {out}")

if errors:
    print("FAIL")
    for e in errors:
        print(" -", e)
    sys.exit(1)
print(f"OK: {pages} pages; PDF text: headings, AI line last, R and K ids, names, percentages, 'N of 32' and 'about N' traced")
