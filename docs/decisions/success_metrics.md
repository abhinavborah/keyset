---
type: Decision
title: Success metrics and failure warnings
description: The three headline numbers, their targets, the failure thresholds, and the guardrails.
tags: [decision, metrics]
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-20T22:25:07Z }
---

# Success metrics and failure warnings

Decided by the orchestrator after the wave 2 review, 2026-12-21. All targets are starting values to tune after 30 days of data.

## Headline
1. Owner drill time. Each month, security picks 5 live keys at random and times how long it takes to name the owner, the purpose and what the key can reach. Target under 15 minutes per key. Baseline: 3 days in the leaked-key incident (one case, n = 1). Tracks the [real problem](real_problem.md).
2. Time to grant, median and p90, by tier. Targets: Tier 1 under 5 minutes; Tier 2 median under 4 working hours, p90 under 1 working day; Tier 3 median under 1 working day, p90 under 2 working days.
3. Bypass rate, the failure warning. Monthly: integration and bot token creations in the org audit logs of each tool, with no matching approved request, divided by all such creations. Every approved key is created with its request id in its name or note, so the match is exact. Known blind spot: personal tokens may not appear in org audit logs (assumption, unverified per tool); the quarterly manual scan and the v2 token approval policy cover it. Target under 5% by the end of the first quarter. Failure: above 10% in any month, or rising two months in a row. A rising bypass rate means the process is too slow or too hard, even if every other number looks good.

## Guardrails (one line each in the brief)
- Turned off on time: 98% or more of expired keys that were unused in their last 30 days stop working at expiry. Used keys follow the grace rule in [v1 scope](v1_scope.md), so this guardrail never rewards breaking a live integration.
- Rubber-stamp signal: an approver with 100% approvals over 20 or more decisions, or a median under 10 seconds per decision, triggers a sample re-check.
- Emergency share: under 5% of grants, each reviewed the next working day.

## Not headlined
Share auto-approved, decline rate, re-request rate, legacy keys claimed (tracked during the claim campaign).

## Addendum 2026-12-21
- Emergency guardrail also flags one person using the emergency path more than twice a month (from [emergency path](emergency_path.md)), as the brief states.
- Escalation clock: a request moves to the backup decider when its own age passes the tier target (for Tier 3, 1 working day). The median and p90 are what we report.
