---
type: Decision
title: v1 scope and what is left out
description: What v1 builds, including the legacy key claim campaign, and what waits.
tags: [decision, scope, priorities]
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-20T21:54:07Z }
---

# v1 scope and what is left out

Decided by the user at Gate A, 2026-12-21: legacy keys are in v1. Order and duplicate rule revised 2026-12-21 after the wave 2 review.

## v1 builds, in order
1. Request flow with tiers, owner, fallback owner, purpose, scope, target and expiry captured at creation. First, because it stops the problem growing at about 40 keys a month and every later step reads this record.
2. Emergency path ([emergency path](emergency_path.md)). Second, because a slow urgent path is the main reason to go around the process.
3. Legacy claim campaign for the roughly 600 existing keys. Each key goes to a likely owner (the creator if still employed, else the tool admin). The owner picks keep (add purpose and expiry), turn off, or not mine. Unclaimed after 30 days: paused (reversible) for 14 days, then turned off. Keys used in the last 7 days, or with a known dependency, are never paused without a named owner; they escalate to the tool admin and security (to security alone when the tool admin is the recipient). A key marked "not mine" goes to the tool admin. Third, because it needs the record from step 1 to put claimed keys into.
4. Expiry with owner-confirmed renewal: reminders 14 days and 1 day before, to the owner and the fallback owner. Renewal is one click and shows last use. No hard cap on renewals, because a hard cap breaks keys something depends on. Keys unused for 90 days need a reason to renew. A key used in the last 7 days is never stopped silently: with no answer, it gets a 7-day grace and goes to the tool admin.
5. Leaver handover: the HR leaver event moves ownership to the fallback owner, who must keep or turn off within 7 days.

## Duplicate check (part of step 1)
At request time, match tool plus scopes plus target (channel, repo or object) against existing keys. Purpose is only a tie-breaker, because half the legacy keys have no purpose. Match rule: same tool and target, and the requested scopes are a subset of the existing key's scopes. On a match, the requester sees every matching key, its owner and last use. Reuse means the owner extends the existing integration (for example the existing deploy-alerts bot also posts the requester's service's deploys). The secret is never copied or shared, because anyone who holds a key can use it. If the requester picks "I need a new key", a reason is required and the tool admin decides with the duplicate flag shown. If the owner of the existing key says no, or does not act within the Tier 2 target, the request goes to the tool admin as a new-key request with the duplicate flag (added 2026-12-21 after the wave 9 review).

## Left out of v1, and why
- Automatic discovery scanning of every tool: the bypass number comes from a monthly audit-log proxy ([success metrics](success_metrics.md)); a quarterly manual scan checks the proxy.
- Personal token policy changes: per-tool settings, v2.
- Technical rotation and storage: out of scope in the assignment.
- Bulk approve: risk of rubber-stamping. Owners may act on several of their own keys at once in the claim campaign.
- Expiry reminder screens in the prototype: described in the brief only.
- AI risk scoring: tier rules are enough at 40 requests a month.

## Addendum 2026-12-21: the end of a key's life is now in the prototype
The user asked for it after a feasibility check. Reminders, renewal, the 7 day grace and the handover when someone leaves are built in the app, not only described in the brief. This replaces the line "Expiry reminder screens in the prototype: described in the brief only". If the work does not pass its review by 22 December 21:00 IST, it is left out and the brief says "designed, not built".

Still not built: real HR and Slack connections, the pre-approved list, the bypass count, and people with approval duties who leave.
