---
type: Decision
title: Prototype screens and flows
description: The screens the clickable prototype shows, per role, and how the 4 requests move through them.
tags: [decision, prototype, flows]
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-20T22:25:28Z }
---

# Prototype screens and flows

Decided by the orchestrator from the Gate A decisions, 2026-12-21, revised after the wave 2 review. Builds on [prototype surface](prototype_surface.md), [decision roles](decision_roles.md), [emergency path](emergency_path.md) and [v1 scope](v1_scope.md). All names, keys and numbers come from data/kestrel_data.json. This note names no people on purpose.

## Frame
One HTML file. A thin top bar picks the scenario (Request 1 to 4, Legacy claim, Key record) and says which role you are viewing. The rest mocks Slack (desktop layout, a bot named Keybot) and one web page (the key record). Low-fidelity wireframe style: grey boxes, one accent color for the primary action, one warning color used only for high risk. Every screen carries a one-line "why this screen" margin note, always on.

## Requester flow (moment 1: from start to knowing the outcome)
1. Slack message box: the requester types /newkey.
2. Request form (Slack modal): tool; "what should the key do" as plain actions that map to scopes; target (channel, repo or object); purpose (one sentence); duration (default by tier); owner (prefilled: requester); fallback owner (prefilled: manager); "Production is down" toggle that asks for an incident link.
3. Live tier preview inside the form: tier, the deciding tool admin by name from the data, and the target time.
4. Checks before submit:
   - Duplicate (request 3): "A key already does this" with the key, its owner and last use. Show every matching key (the data has two that already post to the same channel). Primary action "Ask the owner to add your service to the existing bot" (no secret is shared). Secondary "I need a new key" with a required reason.
   - Own unused key (request 1): the requester already created a key on the same tool that is unused and has no owner, and that reads different objects. Show it: "Claim it or turn it off?" Do not offer reuse. The request goes ahead.
5. Submitted: Keybot DM with a status tracker (Submitted, With tool admin, With security, Ready) and the expected time.
6. Outcome: auto-approved at once (request 1); approved narrower with the reason (request 2); the owner adds the requester's service to the existing bot (request 3); emergency key ready with a 4-hour countdown and the review notice (request 4). A decline always says why and what to do next.

## Decider screens (moment 2: approve or decline one request)
- Request 2, tool admin card: who, which tool, for what, how long they have waited; "This key could:" in plain words with dangerous actions flagged; the suggested narrower grant next to the request, one click; context (purpose, duplicates, the requester's existing keys and last use, owner and fallback owner); actions "Approve narrower" (primary), "Approve as asked", "Decline" with a pick-list reason, "Open key record". No bulk approve.
- Request 2, decline branch: on the tool admin card, Decline opens a pick-list reason, then shows the requester's decline DM with the next step.
- Request 2, security card: the same card after the tool admin step, showing the tool admin's decision and reason.
- Decider name: the card shows table_b decider as the decider and the tool's other admin as "backup at target time".
- Request 4, security after-review card: the emergency grant, the incident link, a live "Turn off now", and the linked existing key with no owner (the payments webhook key whose creator left), with "Assign an owner".

## Other v1 views
- Key record (web), for the payments webhook key only: owner, fallback owner, purpose, scopes, tier, created, expires, last used, depends on, history of every decision.
- Legacy claim (Slack): the claim message to the engineer who created the duplicate Slack key and the over-privileged GitHub key (from the data). Per key: Keep (add purpose and expiry, with a narrower scope suggested for the over-privileged key), "Move to the existing bot, then turn off" (suggested for the duplicate, which is still in use), Not mine. The count comes from the data.

## Cut
Expiry reminder screen (brief only). Margin-note toggle.

## Addendum 2026-12-21
The user asked for a proper app instead of fixed flows. The Frame section above is replaced by [the app architecture](app_architecture.md). The content of each screen (what the form asks, what each card shows, the checks) still applies. Margin notes are dropped.
