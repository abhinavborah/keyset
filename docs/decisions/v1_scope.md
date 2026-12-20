---
type: Decision
title: v1 scope and what is left out
description: What v1 builds, including the legacy key claim campaign, and what waits.
tags: [decision, scope, priorities]
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-20T21:54:07Z }
---

# v1 scope and what is left out

Decided by the user at Gate A, 2026-12-21: legacy keys are in v1.

## v1 builds
1. New key request flow with tiers, owner and fallback owner, purpose, scope and expiry captured at creation.
2. Duplicate check at request time: match tool plus purpose against existing keys. Show the existing key and its owner. Options: ask the owner to reuse it (the owner adds the requester's use to the record), or request a new key with a reason. The decider sees the duplicate flag.
3. Expiry with owner-confirmed renewal: reminders 14 days and 1 day before. Renewal is one click and shows last used. No hard cap on renewals. Keys unused for 90 days are not renewed without a reason.
4. Turn-off: owner turns off from Slack or the key record. Leaver event from HR moves ownership to the fallback owner, who must keep or turn off within 7 days.
5. Legacy claim campaign for the roughly 600 existing keys: each key goes to a likely owner (the creator if still employed, else the tool admin). The owner picks keep (add purpose and expiry), turn off, or not mine. Unclaimed after 30 days: paused (reversible) for 14 days, then turned off. Keys used in the last 7 days are never paused without a named owner; they escalate to the tool admin and security instead.

## Left out of v1, and why
- Automatic discovery scanning of every tool: security did a one-off find of 600 keys; repeat it quarterly by hand to measure bypass.
- Personal token policy changes: per-tool settings, v2.
- Technical rotation and storage: out of scope in the assignment.
- Bulk approve: risk of rubber-stamping. Only bulk for the claim campaign keep or turn-off actions by the owner.
- AI risk scoring: tier rules are enough at 40 requests a month.
