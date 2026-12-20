#!/usr/bin/env python3
"""Check the mock data and compute the numbers the brief quotes.

Reads people.csv, table_a_keys.csv, table_b_requests.csv (same folder).
Writes kestrel_data.json and stats.md. Exit 1 on any failed check.
Standard library only.
"""
import csv
import json
import sys
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
TODAY = date(2026, 12, 21)
SCALE_TO = 600

A_COLS = ["key_id", "tool", "key_name", "scopes", "access_level", "data_sensitivity",
          "environment", "purpose", "created_by", "creator_status", "owner", "created_at",
          "last_used_at", "depends_on", "duplicate_of", "tier", "flag"]
B_COLS = ["request_id", "requester", "team", "manager", "tool", "scopes_requested", "purpose",
          "duration", "urgency", "incident_link", "matched_existing_key", "tier", "path",
          "decider", "outcome", "suggested_narrower_scope"]
P_COLS = ["name", "team", "role", "manager", "status", "tools_admin"]
TOOLS = ["Slack", "Salesforce", "GitHub", "Jira", "Zendesk", "Datadog", "PagerDuty",
         "Snowflake", "Stripe", "Google Workspace"]
SPECIAL_DECIDERS = {"Auto-approve", "Self-serve"}
# scopes that create keys or span the whole org: always Tier 3
BROAD_SCOPES = {"admin:org", "admin.directory.user", "admin.directory.group", "api_keys:write"}

errors = []


def check(ok, msg):
    if not ok:
        errors.append(msg)


def read(name, cols):
    with open(HERE / name, newline="", encoding="utf-8") as f:
        r = csv.DictReader(f)
        check(r.fieldnames == cols, f"{name}: columns differ from spec: {r.fieldnames}")
        return list(r)


def days_ago(s):
    return (TODAY - date.fromisoformat(s)).days


def tier_for(row):
    """Tier rules from decision_roles.md (highest factor wins)."""
    scopes = {s.strip() for s in row["scopes"].split(";")}
    acc, sens, env = row["access_level"], row["data_sensitivity"], row["environment"]
    if acc == "admin" or scopes & BROAD_SCOPES:
        return 3
    if acc == "write" and (env == "prod" or sens in ("customer", "payment")):
        return 3
    if acc == "read" and sens == "public" and len(scopes) == 1:
        return 1
    return 2


def pct(n, d):
    return round(100 * n / d, 1)


people_rows = read("people.csv", P_COLS)
a = read("table_a_keys.csv", A_COLS)
b = read("table_b_requests.csv", B_COLS)
people = {p["name"]: p for p in people_rows}

# ---- counts
check(len(a) == 32, f"table A has {len(a)} rows, need 32")
check(len(b) == 4, f"table B has {len(b)} rows, need 4")
check(len(people) == len(people_rows), "duplicate names in people.csv")
check(len({r["key_id"] for r in a}) == len(a), "duplicate key_id")

# ---- people integrity
admins = {t: [] for t in TOOLS}
for p in people_rows:
    check(p["status"] in ("active", "left"), f"people: bad status {p['name']}")
    if p["manager"]:
        check(p["manager"] in people, f"people: unknown manager {p['manager']}")
    for t in filter(None, p["tools_admin"].split(";")):
        check(t in admins, f"people: unknown tool {t}")
        admins.setdefault(t, []).append(p["name"])
        check(p["status"] == "active", f"people: leaver {p['name']} is a tool admin")
for t in TOOLS:
    check(admins.get(t), f"no tool admin for {t}")

# ---- table A row checks
ids = {r["key_id"]: r for r in a}
for r in a:
    k = r["key_id"]
    check(r["tool"] in TOOLS, f"{k}: unknown tool {r['tool']}")
    check(r["access_level"] in ("read", "write", "admin"), f"{k}: access_level")
    check(r["data_sensitivity"] in ("public", "internal", "customer", "payment"), f"{k}: sensitivity")
    check(r["environment"] in ("prod", "non-prod"), f"{k}: environment")
    check(r["creator_status"] in ("active", "left"), f"{k}: creator_status")
    check(r["created_by"] in people, f"{k}: unknown creator {r['created_by']}")
    if r["created_by"] in people:
        check(people[r["created_by"]]["status"] == r["creator_status"], f"{k}: creator_status mismatch")
    if r["owner"]:
        check(r["owner"] in people, f"{k}: unknown owner {r['owner']}")
        check(r["owner"] in people and people[r["owner"]]["status"] == "active", f"{k}: owner not active")
    check(r["created_at"] <= r["last_used_at"], f"{k}: created after last used")
    check(date.fromisoformat(r["last_used_at"]) <= TODAY, f"{k}: last used in the future")
    if r["duplicate_of"]:
        check(r["duplicate_of"] in ids, f"{k}: duplicate_of {r['duplicate_of']} not found")
        check(r["duplicate_of"] != k, f"{k}: duplicate of itself")
        if r["duplicate_of"] in ids:
            check(ids[r["duplicate_of"]]["tool"] == r["tool"], f"{k}: duplicate across tools")
    check(r["tier"] == str(tier_for(r)), f"{k}: tier {r['tier']} but rules give {tier_for(r)}")

# ---- required rows
left = [r for r in a if r["creator_status"] == "left"]
check(left, "no key with a creator who left")
check(any(days_ago(r["last_used_at"]) > 180 for r in a), "no key unused over 180 days")
dups = [r for r in a if r["duplicate_of"]]
check(len(dups) == 1, f"need exactly 1 duplicate pair, got {len(dups)}")
dup_original = dups[0]["duplicate_of"] if dups else None
check(dups and dups[0]["tool"] == "Slack" and "deploy" in dups[0]["key_name"], "duplicate pair is not Slack deploy alerts")
overpriv = [r for r in a if r["flag"].startswith("OVER-PRIVILEGED")]
check(len(overpriv) == 1 and overpriv[0]["access_level"] == "admin", "need 1 over-privileged admin key")
dep_no_owner = [r for r in a if r["depends_on"] and not r["owner"]]
check(any(r["tool"] == "Stripe" for r in dep_no_owner), "no unowned Stripe key with a dependency")

# ---- table B checks
expect_tier = {"R-001": "1", "R-002": "3", "R-003": "2", "R-004": "Emergency"}
for r in b:
    q = r["request_id"]
    check(q in expect_tier and r["tier"] == expect_tier[q], f"{q}: tier {r['tier']}")
    check(r["tool"] in TOOLS, f"{q}: unknown tool")
    check(r["requester"] in people, f"{q}: unknown requester")
    if r["requester"] in people:
        check(people[r["requester"]]["manager"] == r["manager"], f"{q}: manager differs from people.csv")
        check(people[r["requester"]]["team"] == r["team"], f"{q}: team differs from people.csv")
        check(people[r["requester"]]["status"] == "active", f"{q}: requester left")
    if r["decider"] in SPECIAL_DECIDERS:
        pass
    else:
        check(r["decider"] in people, f"{q}: unknown decider {r['decider']}")
        check(r["decider"] in admins.get(r["tool"], []), f"{q}: decider is not admin of {r['tool']}")
        check(r["decider"] != r["requester"] and r["decider"] != r["manager"], f"{q}: decider conflict")
    check(r["suggested_narrower_scope"] != "", f"{q}: empty suggested_narrower_scope")
    check(bool(r["outcome"]), f"{q}: empty outcome")
    if r["matched_existing_key"]:
        m = ids.get(r["matched_existing_key"])
        check(m is not None, f"{q}: matched key not in table A")
        if m:
            check(m["tool"] == r["tool"], f"{q}: matched key is another tool")
by_id = {r["request_id"]: r for r in b}
check(by_id["R-003"]["matched_existing_key"] == dup_original, "R-003 must match the original Slack deploy-alerts key")
check(by_id["R-004"]["incident_link"].startswith("INC-"), "R-004 needs an incident link")
check(by_id["R-002"]["tool"] == "GitHub" and by_id["R-002"]["scopes_requested"] == "admin:org", "R-002 must ask GitHub org admin")
check(by_id["R-004"]["tool"] == "Stripe", "R-004 must be Stripe")
check(by_id["R-001"]["tool"] == "Salesforce", "R-001 must be Salesforce")

if errors:
    print("CHECKS FAILED:")
    for e in errors:
        print(" -", e)
    sys.exit(1)

# ---- derived numbers (all computed here, never typed)
n = len(a)
defs = [
    ("no_purpose", "keys with empty purpose", lambda r: not r["purpose"]),
    ("no_owner", "keys with empty owner", lambda r: not r["owner"]),
    ("no_purpose_and_no_owner", "keys with empty purpose and empty owner", lambda r: not r["purpose"] and not r["owner"]),
    ("creator_left", "keys whose creator_status is left", lambda r: r["creator_status"] == "left"),
    ("unused_over_90d", "keys with last_used_at more than 90 days before 2026-12-21", lambda r: days_ago(r["last_used_at"]) > 90),
    ("unused_over_180d", "keys with last_used_at more than 180 days before 2026-12-21", lambda r: days_ago(r["last_used_at"]) > 180),
    ("admin_keys", "keys with access_level admin (all)", lambda r: r["access_level"] == "admin"),
    ("admin_overprivileged", "admin keys where the purpose needs less (flag starts OVER-PRIVILEGED)", lambda r: r["flag"].startswith("OVER-PRIVILEGED")),
    ("depends_no_owner", "keys with a known dependency and empty owner", lambda r: bool(r["depends_on"]) and not r["owner"]),
    ("tier_3", "keys in tier 3", lambda r: r["tier"] == "3"),
    ("healthy", "keys with a purpose and an owner and used within 90 days", lambda r: bool(r["purpose"]) and bool(r["owner"]) and days_ago(r["last_used_at"]) <= 90),
]
stats = {"keys_total": n, "scaled_to_keys": SCALE_TO, "as_of": TODAY.isoformat()}
lines = []
for key, desc, fn in defs:
    c = sum(1 for r in a if fn(r))
    est = round(c / n * SCALE_TO)
    stats[key] = {"count": c, "of": n, "percent": pct(c, n), "estimate_at_600": est, "formula": f"count({desc}) / {n} * 100"}
    lines.append((key, desc, c, pct(c, n), est))
dup_pairs = len({r["duplicate_of"] for r in a if r["duplicate_of"]})
stats["duplicate_pairs"] = {"count": dup_pairs, "estimate_at_600": round(dup_pairs / n * SCALE_TO),
                            "formula": "count(distinct duplicate_of values among keys with duplicate_of set)"}
# keys with at least one of: no owner, no purpose, creator left (the "nobody can say" group)
no_answer = sum(1 for r in a if not r["owner"] or not r["purpose"])
stats["no_owner_or_no_purpose"] = {"count": no_answer, "of": n, "percent": pct(no_answer, n),
                                   "estimate_at_600": round(no_answer / n * SCALE_TO),
                                   "formula": f"count(owner empty OR purpose empty) / {n} * 100"}
stats["by_tier"] = {t: sum(1 for r in a if r["tier"] == t) for t in ("1", "2", "3")}
stats["leavers"] = sum(1 for p in people_rows if p["status"] == "left")
stats["table_b_tiers"] = {r["request_id"]: r["tier"] for r in b}
stats["required_rows"] = {
    "creator_left": [r["key_id"] for r in left],
    "unused_over_180d": [r["key_id"] for r in a if days_ago(r["last_used_at"]) > 180],
    "duplicate_pair": [dup_original, dups[0]["key_id"]],
    "over_privileged_admin": [r["key_id"] for r in overpriv],
    "important_dependency_no_owner": [r["key_id"] for r in dep_no_owner],
}

out = {"table_a": a, "table_b": b, "stats": stats}
(HERE / "kestrel_data.json").write_text(json.dumps(out, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

md = ["# Derived numbers", "",
      f"Computed by build_data.py from table_a_keys.csv ({n} keys), as of {TODAY.isoformat()}. "
      f"Estimates scale each share to {SCALE_TO} keys (estimate, not a count).", "",
      "| Number | Formula | Count | Share | Estimate at 600 |", "|---|---|---|---|---|"]
for key, desc, c, p, est in lines:
    md.append(f"| {key} | count({desc}) / {n} | {c} of {n} | {p}% | about {est} (estimate) |")
md.append(f"| duplicate_pairs | distinct duplicate_of values | {dup_pairs} | | about {stats['duplicate_pairs']['estimate_at_600']} (estimate) |")
md.append(f"| no_owner_or_no_purpose | count(owner empty OR purpose empty) / {n} | {no_answer} of {n} | {pct(no_answer, n)}% | about {stats['no_owner_or_no_purpose']['estimate_at_600']} (estimate) |")
md += ["", f"Tier mix in Table A: tier 1 {stats['by_tier']['1']}, tier 2 {stats['by_tier']['2']}, tier 3 {stats['by_tier']['3']}.",
       f"People who left: {stats['leavers']} of {len(people_rows)}.", "",
       "Required rows: " + "; ".join(f"{k}: {', '.join(v)}" for k, v in stats["required_rows"].items()) + ".", "",
       "Limit: the 32 keys are a mock sample built to look like a 500-person company. Scaling to 600 assumes the sample is representative. This is a guess, not a measurement.", ""]
(HERE / "stats.md").write_text("\n".join(md), encoding="utf-8")

print("All checks passed.")
print("\n".join(md))
