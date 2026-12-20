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
Columns: request_id, requester, team, manager, tool, scopes_requested, purpose, duration, urgency, incident_link, matched_existing_key, tier, path, decider, outcome, suggested_narrower_scope.
1. Routine: analyst wants read-only Salesforce opportunities for a revenue dashboard. Tier 1, auto-approved.
2. Broad: engineer wants GitHub org admin for a repo migration. Tier 3. Suggested narrower: write on the named repos for 14 days.
3. Duplicate: engineer wants a Slack key to post deploy alerts, which an existing Table A key already does. Routed to reuse.
4. Urgent: payments webhook failing in production, engineer needs Stripe write within the hour. Emergency path, 4 hours.

## Derived numbers the brief quotes (computed by script, never typed by hand)
Share of keys with no known purpose; share with no owner; share created by people who left; share unused over 90 days and over 180 days; count of duplicate pairs; count of admin keys where the purpose needs less; count of keys something depends on that have no owner. Scale each share to the 600 keys as an estimate, marked as such.
