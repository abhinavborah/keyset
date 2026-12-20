---
type: Decision
title: Emergency key path
description: Capped break-glass rule for the within-the-hour production case.
tags: [decision, emergency]
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-20T21:54:07Z }
---

# Emergency key path

Decided by the user at Gate A, 2026-12-21 (capped break-glass).

## Rule
- Who: any engineer with an open incident. The incident link is the qualifier. Assumption: an incident tool exists and links can be checked.
- Requester gives: an incident link, the tool, the scope, why now.
- Grant: at once, no human step. Scope is capped at write. No admin.
- Expiry: 4 hours, no renewal. A longer need becomes a normal request.
- Live notice: the tool admin and the security channel get a Slack message at once, with a "Turn off now" button.
- If admin scope is needed: the on-call tool admin is paged and must approve within 15 minutes.
- Duplicate check: it runs and its result is shown, but it never blocks an emergency grant. An existing key is never reused by copying its secret.
- Review: one security person reviews every emergency grant on the next working day. If the incident involves an existing key with no owner, the review assigns one.
- Abuse signal: emergency share of all grants over 5 percent, or one person using it more than twice a month.
