#!/usr/bin/env python3
"""Check deliverables/brief.typ. Usage: check_brief.py [--release]. Needs the typst CLI."""
import json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TYP = ROOT / "deliverables" / "brief.typ"
PDF = ROOT / "deliverables" / "brief.pdf"
HEADINGS = ["Users", "Problem", "Solution", "Priorities", "Success", "Assumptions and open questions"]
AI_LINE = "AI use: I used Claude for research, mock data, drafting and the prototype code; the decisions are mine."
errors = []


def check(ok, msg):
    if not ok:
        errors.append(msg)


src = TYP.read_text(encoding="utf-8")

r = subprocess.run(["typst", "compile", str(TYP), str(PDF)], capture_output=True, text=True)
check(r.returncode == 0, "typst compile failed: " + r.stderr.strip()[:300])

if PDF.exists():
    pages = len(re.findall(rb"/Type\s*/Page[^s]", PDF.read_bytes()))
    check(1 <= pages <= 2, f"page count {pages}, need at most 2")

q = subprocess.run(["typst", "query", str(TYP), "heading", "--format", "json"], capture_output=True, text=True)
if q.returncode == 0:
    found = [h["body"].get("text", "") if isinstance(h["body"], dict) else "" for h in json.loads(q.stdout)]
    if found != HEADINGS:  # body may be a sequence node; fall back to source order
        found = re.findall(r"^= (.+)$", src, re.M)
    check(found == HEADINGS, f"headings {found} != {HEADINGS}")
else:
    check(False, "typst query failed: " + q.stderr.strip()[:200])

check(AI_LINE in src, "AI-use line missing or changed")

m = re.search(r"^= Solution$(.*?)^= Priorities$", src, re.M | re.S)
sol = m.group(1) if m else ""
for rid in ("R-001", "R-002", "R-003", "R-004"):
    check(rid in sol, f"{rid} not in Solution")

low = src.lower()
check("bypass rate" in low, "words 'bypass rate' missing")
check("failure threshold" in low, "words 'failure threshold' missing")

ref = (ROOT / "data" / "stats.md").read_text(encoding="utf-8")
for p in (ROOT / "docs" / "decisions").glob("*.md"):
    ref += "\n" + p.read_text(encoding="utf-8")
for pct in sorted(set(re.findall(r"\d+(?:\.\d+)?%", src))):
    check(pct in ref, f"percentage {pct} not in stats.md or a decision note")
stats = (ROOT / "data" / "stats.md").read_text(encoding="utf-8")
for n in sorted(set(re.findall(r"\b(\d+) of 32\b", src))):
    check(f"{n} of 32" in stats, f"'{n} of 32' not in stats.md")

for bad in ("\u2014", "\u2013", "--"):
    check(bad not in src, f"forbidden dash {bad!r} in brief.typ")

if "--release" in sys.argv:
    check("[link]" not in src, "placeholder [link] still present")

if errors:
    print("FAIL")
    for e in errors:
        print(" -", e)
    sys.exit(1)
print(f"OK: {pages} pages, headings, AI line, requests, numbers traced")
