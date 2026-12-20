---
type: Decision
title: Mock data spec for Table A and Table B
description: Columns, required rows and derived numbers for the mock data.
tags: [decision, data]
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-20T21:54:07Z }
---

# Mock data spec for Table A and Table B

Decided by the orchestrator, 2026-12-21. Contract for the data packet and for brief and prototype packets.

## Table A, existing keys (32 rows)
Columns, in this order: key_id, tool, key_name, scopes, access_level (read, write, admin), data_sensitivity (public, internal, customer, payment), environment (prod, non-prod), purpose (empty if unknown), created_by, creator_status (active, left), owner (empty if none), created_at, last_used_at, depends_on (what breaks if turned off, empty if nothing known), duplicate_of (key_id or empty), tier (1, 2, 3, from decision_roles), flag (short free text).
Tools: Slack, Salesforce (CRM), GitHub, Jira, Zendesk, Datadog, PagerDuty, Snowflake, Stripe, Google Workspace. Use each tool's real scope vocabulary in plain form.
Dates are relative to 2026-12-21. People are fictional, with Indian and international names, consistent across rows.
Required rows: a key whose creator left; a key unused more than 6 months; two keys doing the same job (Slack deploy alerts); a key with far more access than its purpose (admin where read is enough); a key something important depends on (for example payment webhooks or the revenue dashboard).

## Table B, new requests (4 rows)
Columns: request_id, requester, team, manager, tool, scopes_requested, target, access_level, data_sensitivity, environment, purpose, duration, urgency, incident_link, matched_existing_key, related_key, tier, path, decider, second_decider, outcome, suggested_narrower_scope.
1. Routine: analyst wants read-only Salesforce opportunities for a revenue dashboard. Tier 1, auto-approved.
2. Broad: engineer wants GitHub org admin for a repo migration. Tier 3. Suggested narrower: write on the named repos for 14 days.
3. Duplicate: engineer wants a Slack key to post deploy alerts, which an existing Table A key already does. Routed to reuse.
4. Urgent: payments webhook failing in production, engineer needs Stripe write within the hour. Emergency path, 4 hours.

## Revision 2026-12-21 after the wave 2 review
- Tier rules and the production definition follow [decision roles](decision_roles.md). build_data.py computes the tier for every row of both tables with one function and asserts it equals the tier column.
- Table A has a target column after scopes (channel, repo or object).
- kestrel_data.json also holds people and a tool_admins map (tool to 1 or 2 admins). Slack, GitHub, Salesforce and Stripe have 2 admins each.
- Request 1 is a read-only dashboard key with no sensitive data, so Tier 1 under the rule. Its requester already created an unused, ownerless key on the same tool, shown as related_key.
- Request 3 matches the existing deploy-alerts key on tool plus scopes plus target. Outcome: the owner extends the existing bot to the new channel. No decider unless the requester asks for a new key.
- Request 4 related_key is the Stripe payments webhook key with no owner.
- Request 2 suggested narrower scope: admin on the 6 named repos only, plus the right to create repos in the main org, 14 days, no org admin (GitHub docs, Transferring a repository: transfer needs repo admin and repo-create rights in the target). second_decider names a security person.

## Revision 2 2026-12-21 after the wave 3 review
- Environment comes from a per-tool map in build_data.py (decision_roles.md), asserted per row.
- Table A gains org_wide (yes, no) after target. Org-wide scope is Tier 3. Sensitive data includes employee personal data and private source code.
- Every tool has two admins. No one decides their own request (asserted).
- tier_fn caps emergency: an emergency request with admin scope is "Emergency plus admin approval", per emergency_path.md.
- Request 3: duration 90 days (Tier 2 default); matches both deploy-alerts keys by the subset rule; outcome is that the owner adds the requester's service to the existing bot.

## Revision 3 2026-12-21 after the wave 4 review
- data_sensitivity values: public, internal, customer, payment, employee, source_code.
- Tier 3 is narrowed in decision_roles.md: admin or key-creating, org-wide, or write to sensitive data. Environment no longer sets the tier.
- A per-target environment override (the catalog marks sandbox or test-mode targets non-production), used for the Stripe test-mode key.
- org_wide is asserted yes when any org-wide scope is present (a named set in build_data.py).
- stats add tier 1, 2 and 3 counts and the monthly load counts (auto, tool admin, security) for the brief to quote as counts.

## Derived numbers the brief quotes (computed by script, never typed by hand)
Share of keys with no known purpose; share with no owner; share created by people who left; share unused over 90 days and over 180 days; count of duplicate pairs; count of admin keys where the purpose needs less; count of keys something depends on that have no owner. Scale only shares based on 5 or more keys to 600, marked as an estimate. Quote small counts as sample counts (for example 1 of 32). Also compute the tier mix and the monthly load at 40 requests: auto, tool admin decisions, security reviews.
