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
MIN_SCALE_COUNT = 5  # scale a share to 600 only when it rests on at least this many keys
REQUESTS_PER_MONTH = 40

A_COLS = ["key_id", "tool", "key_name", "scopes", "target", "org_wide", "access_level",
          "data_sensitivity", "environment", "purpose", "created_by", "creator_status", "owner", "created_at",
          "last_used_at", "depends_on", "duplicate_of", "tier", "flag"]
B_COLS = ["request_id", "requester", "team", "manager", "tool", "scopes_requested", "target",
          "org_wide", "access_level", "data_sensitivity", "environment", "purpose", "duration", "urgency",
          "incident_link", "matched_existing_key", "related_key", "tier", "path", "decider",
          "second_decider", "outcome", "suggested_narrower_scope"]
P_COLS = ["name", "team", "role", "manager", "status", "tools_admin"]
TOOLS = ["Slack", "Salesforce", "GitHub", "Jira", "Zendesk", "Datadog", "PagerDuty",
         "Snowflake", "Stripe", "Google Workspace"]
SPECIAL_DECIDERS = {"Auto-approve", "Self-serve", ""}  # "" = reuse path, the key owner acts
# production = serves customers or moves money; set per tool (decision_roles.md), asserted per row
PROD_TOOLS = {"GitHub", "Salesforce", "Zendesk", "Datadog", "PagerDuty", "Snowflake", "Stripe"}
SENSITIVE = {"customer", "payment", "employee", "source_code"}
SENS_VALUES = {"public", "internal"} | SENSITIVE
# per-target override of the per-tool map: the catalog marks sandbox or test-mode targets non-production.
# K-029 is the Stripe test-mode key. Environment is context for the decider; it never sets the tier.
ENV_OVERRIDE = {"K-029": "non-prod"}
# scopes that create keys or are admin: always Tier 3
BROAD_SCOPES = {"admin:org", "admin.directory.user", "admin.directory.group", "api_keys:write"}
# scopes that reach every user, file, repo or record in the tool: org_wide must be yes, so Tier 3
ORG_WIDE_SCOPES = BROAD_SCOPES | {"drive.readonly", "admin.reports.audit.readonly", "users:read.email"}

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


def tier_fn(row):
    """The one tier rule, from decision_roles.md. Works on a row of either table.

    Tier 3: admin or key-creating scope, org-wide scope, or write to sensitive data.
    Tier 2: any other write, or read of sensitive data. Tier 1: the rest.
    Environment does not affect the tier. Emergency rules are unchanged.
    """
    scopes = {s.strip() for s in (row.get("scopes") or row["scopes_requested"]).split(";")}
    acc, sens = row["access_level"], row["data_sensitivity"]
    needs_admin = acc == "admin" or bool(scopes & BROAD_SCOPES)
    if row.get("urgency") == "emergency":
        return "Emergency plus admin approval" if needs_admin else "Emergency"
    sensitive = sens in SENSITIVE
    if needs_admin or row["org_wide"] == "yes" or (acc == "write" and sensitive):
        return "3"
    return "2" if acc == "write" or sensitive else "1"


_e = {"urgency": "emergency", "scopes": "x", "access_level": "write", "data_sensitivity": "payment", "environment": "prod", "org_wide": "no"}
assert tier_fn(_e) == "Emergency" and tier_fn({**_e, "access_level": "admin"}) == "Emergency plus admin approval"


def dup_matches(tool, target, scopes, exclude=None):
    """Duplicate rule (v1_scope.md): same tool and target, requested scopes a subset of the key's scopes."""
    want = {x.strip() for x in scopes.split(";")}
    return [k["key_id"] for k in a
            if k["key_id"] != exclude and k["tool"] == tool and k["target"] == target
            and want <= {x.strip() for x in k["scopes"].split(";")}]


def pct(n, d):
    return round(100 * n / d, 1)


def est(c, d):
    """Scale a share to SCALE_TO keys; None when the count is too small to scale."""
    return round(c / d * SCALE_TO) if c >= MIN_SCALE_COUNT else None


def est_txt(e):
    return f"about {e} (estimate)" if e is not None else "not scaled (under 5 keys)"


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
    check(len(admins.get(t, [])) == 2, f"{t} needs exactly 2 admins, has {len(admins.get(t, []))}")

# ---- table A row checks
ids = {r["key_id"]: r for r in a}
for r in a:
    k = r["key_id"]
    check(r["tool"] in TOOLS, f"{k}: unknown tool {r['tool']}")
    check(r["access_level"] in ("read", "write", "admin"), f"{k}: access_level")
    check(r["data_sensitivity"] in SENS_VALUES, f"{k}: sensitivity")
    check(r["environment"] in ("prod", "non-prod"), f"{k}: environment")
    check(r["environment"] == ENV_OVERRIDE.get(k, "prod" if r["tool"] in PROD_TOOLS else "non-prod"), f"{k}: environment differs from the per-tool map plus override")
    check(r["org_wide"] in ("yes", "no"), f"{k}: org_wide")
    check(not ({x.strip() for x in r["scopes"].split(";")} & ORG_WIDE_SCOPES) or r["org_wide"] == "yes", f"{k}: org-wide scope but org_wide no")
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
            check(r["duplicate_of"] in dup_matches(r["tool"], r["target"], r["scopes"], exclude=k), f"{k}: not a subset match of {r['duplicate_of']}")
    check(r["tier"] == tier_fn(r), f"{k}: tier {r['tier']} but rules give {tier_fn(r)}")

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
    check(r["tier"] == tier_fn(r), f"{q}: tier {r['tier']} but rules give {tier_fn(r)}")
    check(r["access_level"] in ("read", "write", "admin"), f"{q}: access_level")
    check(r["data_sensitivity"] in SENS_VALUES, f"{q}: sensitivity")
    check(not ({x.strip() for x in r["scopes_requested"].split(";")} & ORG_WIDE_SCOPES) or r["org_wide"] == "yes", f"{q}: org-wide scope but org_wide no")
    check(r["environment"] in ("prod", "non-prod"), f"{q}: environment")
    check(r["environment"] == ("prod" if r["tool"] in PROD_TOOLS else "non-prod"), f"{q}: environment differs from the per-tool map")
    check(r["org_wide"] in ("yes", "no"), f"{q}: org_wide")
    check(r["target"] != "", f"{q}: empty target")
    if r["second_decider"]:
        sd = people.get(r["second_decider"])
        check(sd is not None and sd["team"] == "Security" and sd["status"] == "active", f"{q}: second_decider not an active security person")
    if r["related_key"]:
        check(r["related_key"] in ids, f"{q}: related_key not in table A")
    check(r["tool"] in TOOLS, f"{q}: unknown tool")
    check(r["requester"] in people, f"{q}: unknown requester")
    if r["requester"] in people:
        check(people[r["requester"]]["manager"] == r["manager"], f"{q}: manager differs from people.csv")
        check(people[r["requester"]]["team"] == r["team"], f"{q}: team differs from people.csv")
        check(people[r["requester"]]["status"] == "active", f"{q}: requester left")
    if r["decider"] in SPECIAL_DECIDERS:
        check(r["decider"] != "" or r["matched_existing_key"], f"{q}: empty decider without a matched key")
    else:
        check(r["decider"] in people, f"{q}: unknown decider {r['decider']}")
        check(r["decider"] in admins.get(r["tool"], []), f"{q}: decider is not admin of {r['tool']}")
        check(r["decider"] != r["requester"] and r["decider"] != r["manager"], f"{q}: decider conflict")
    check(r["suggested_narrower_scope"] != "", f"{q}: empty suggested_narrower_scope")
    check(bool(r["outcome"]), f"{q}: empty outcome")
    check(r["second_decider"] != r["requester"], f"{q}: requester is the second decider")
    for mk in filter(None, r["matched_existing_key"].split(";")):
        m = ids.get(mk)
        check(m is not None, f"{q}: matched key {mk} not in table A")
        if m:
            check(m["tool"] == r["tool"], f"{q}: matched key is another tool")
    check(sorted(filter(None, r["matched_existing_key"].split(";"))) == sorted(dup_matches(r["tool"], r["target"], r["scopes_requested"])),
          f"{q}: matched_existing_key differs from the duplicate rule")
by_id = {r["request_id"]: r for r in b}
r3 = by_id["R-003"]
r3_matches = dup_matches(r3["tool"], r3["target"], r3["scopes_requested"])
check(sorted(r3_matches) == sorted({dup_original, dups[0]["key_id"]}), f"R-003 must match both deploy-alerts keys, got {r3_matches}")
check(r3["duration"] == "90 days", "R-003 duration must be 90 days")
r1, k1 = by_id["R-001"], ids.get(by_id["R-001"]["related_key"], {})
check(k1.get("created_by") == r1["requester"] and not k1.get("owner") and days_ago(k1["last_used_at"]) > 90,
      "R-001 related_key must be the requester's own unused key with no owner")
r4, k4 = by_id["R-004"], ids.get(by_id["R-004"]["related_key"], {})
check(k4.get("tool") == "Stripe" and not k4.get("owner") and k4.get("depends_on"), "R-004 related_key must be the ownerless Stripe key with a dependency")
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
    e = est(c, n)
    stats[key] = {"count": c, "of": n, "percent": pct(c, n), "estimate_at_600": e, "formula": f"count({desc}) / {n} * 100"}
    lines.append((key, desc, c, pct(c, n), e))
dup_pairs = len({r["duplicate_of"] for r in a if r["duplicate_of"]})
stats["duplicate_pairs"] = {"count": dup_pairs, "estimate_at_600": est(dup_pairs, n),
                            "formula": "count(distinct duplicate_of values among keys with duplicate_of set)"}
# keys with no owner or no purpose (the "nobody can say" group); creator_left is a separate stat above
no_answer = sum(1 for r in a if not r["owner"] or not r["purpose"])
stats["no_owner_or_no_purpose"] = {"count": no_answer, "of": n, "percent": pct(no_answer, n),
                                   "estimate_at_600": est(no_answer, n),
                                   "formula": f"count(owner empty OR purpose empty) / {n} * 100"}
stats["by_tier"] = {t: sum(1 for r in a if r["tier"] == t) for t in ("1", "2", "3")}
for t in ("1", "2", "3"):
    stats[f"tier_{t}"] = {"count": stats["by_tier"][t], "of": n, "percent": pct(stats["by_tier"][t], n)}
# monthly load: Table A tier mix used as the assumption for new requests (a guess, see Limit)
load = {
    "requests_per_month": REQUESTS_PER_MONTH,
    "auto_approved": round(REQUESTS_PER_MONTH * stats["by_tier"]["1"] / n),
    "tool_admin_decisions": round(REQUESTS_PER_MONTH * (stats["by_tier"]["2"] + stats["by_tier"]["3"]) / n),
    "security_reviews": round(REQUESTS_PER_MONTH * stats["by_tier"]["3"] / n),
    "auto_approved_count": round(REQUESTS_PER_MONTH * stats["by_tier"]["1"] / n),
    "formula": f"40 * tier share in Table A; tool admin = tier 2 + tier 3 (first step); security = tier 3 (second step); emergency grants not counted",
    "is_estimate": True,
}
stats["monthly_load_at_40"] = load
stats["leavers"] = sum(1 for p in people_rows if p["status"] == "left")
stats["table_b_tiers"] = {r["request_id"]: r["tier"] for r in b}
stats["r003_duplicate_matches"] = r3_matches
stats["by_org_wide"] = sum(1 for r in a if r["org_wide"] == "yes")
stats["required_rows"] = {
    "creator_left": [r["key_id"] for r in left],
    "unused_over_180d": [r["key_id"] for r in a if days_ago(r["last_used_at"]) > 180],
    "duplicate_pair": [dup_original, dups[0]["key_id"]],
    "over_privileged_admin": [r["key_id"] for r in overpriv],
    "important_dependency_no_owner": [r["key_id"] for r in dep_no_owner],
}

tool_admins = {t: admins[t] for t in TOOLS}
out = {"table_a": a, "table_b": b, "stats": stats, "people": people_rows, "tool_admins": tool_admins}
(HERE / "kestrel_data.json").write_text(json.dumps(out, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

md = ["# Derived numbers", "",
      f"Computed by build_data.py from table_a_keys.csv ({n} keys), as of {TODAY.isoformat()}. "
      f"Estimates scale a share to {SCALE_TO} keys only when it rests on {MIN_SCALE_COUNT} or more keys (estimate, not a count); smaller counts are sample counts.", "",
      "| Number | Formula | Count | Share | Estimate at 600 |", "|---|---|---|---|---|"]
for key, desc, c, p, e in lines:
    md.append(f"| {key} | count({desc}) / {n} | {c} of {n} | {p}% | {est_txt(e)} |")
md.append(f"| duplicate_pairs | distinct duplicate_of values | {dup_pairs} | | {est_txt(stats['duplicate_pairs']['estimate_at_600'])} |")
md.append(f"| no_owner_or_no_purpose | count(owner empty OR purpose empty) / {n} | {no_answer} of {n} | {pct(no_answer, n)}% | {est_txt(stats['no_owner_or_no_purpose']['estimate_at_600'])} |")
md += ["", f"Tier mix in Table A: tier 1 {stats['by_tier']['1']}, tier 2 {stats['by_tier']['2']}, tier 3 {stats['by_tier']['3']}.",
       f"Monthly load at {REQUESTS_PER_MONTH} requests (estimate, uses the Table A tier mix as the assumption): "
       f"{load['auto_approved']} auto-approved, {load['tool_admin_decisions']} tool admin decisions (tier 2 and tier 3 first step), "
       f"{load['security_reviews']} security reviews (tier 3 second step). Emergency grants and their next-day review are not counted.",
       f"People who left: {stats['leavers']} of {len(people_rows)}.", "",
       f"R-003 duplicate matches: {', '.join(r3_matches)}. Org-wide keys: {stats['by_org_wide']} of {n}.", "",
       "Required rows: " + "; ".join(f"{k}: {', '.join(v)}" for k, v in stats["required_rows"].items()) + ".", "",
       "Limit: the 32 keys are a mock sample built to look like a 500-person company. Scaling to 600 assumes the sample is representative. This is a guess, not a measurement.", ""]
(HERE / "stats.md").write_text("\n".join(md), encoding="utf-8")

print("All checks passed.")
print("\n".join(md))
