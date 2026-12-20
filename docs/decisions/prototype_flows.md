---
type: Decision
title: Prototype screens and flows
description: The screens the clickable prototype shows, per role, and how the 4 requests move through them.
tags: [decision, prototype, flows]
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-20T22:18:27Z }
---

# Prototype screens and flows

Decided by the orchestrator from the Gate A decisions, 2026-12-21. Builds on [prototype surface](prototype_surface.md), [decision roles](decision_roles.md), [emergency path](emergency_path.md) and [v1 scope](v1_scope.md).

## Frame
One HTML file. A thin top bar picks the scenario (Request 1 to 4, Legacy claim, Key record) and says which role you are viewing. The rest mocks Slack (desktop layout, a bot named Keybot) and one web page (the key record). Low-fidelity wireframe style: grey boxes, one accent color for the primary action, one warning color used only for high risk. Every screen carries a one-line "why this screen" note in the margin, which the reviewer can toggle off.

## Requester flow (moment 1: from start to knowing the outcome)
1. Slack message box: the requester types /newkey.
2. Request form (Slack modal): tool; "what should the key do" as plain actions that map to scopes; production or not; purpose (one sentence); duration (default by tier); owner (prefilled: requester); fallback owner (prefilled: manager); "Production is down" toggle that asks for an incident link.
3. Live tier preview inside the form: tier, who decides by name, target time. Example: "Tier 2. Rahul (Salesforce admin) decides. Usually under 4 working hours."
4. Duplicate check (request 3): before submit, "A key already does this" with the key, its owner and last use. Actions: "Ask the owner to share it" (primary) or "I need a new key" with a required reason.
5. Submitted: Keybot DM with a status tracker (Submitted, With tool admin, With security, Ready) and the expected time.
6. Outcome: auto-approved at once (request 1); approved narrower with the reason (request 2); redirected to the existing owner (request 3); emergency key ready with a 4-hour countdown and the review notice (request 4). A decline always says why and what to do next.

## Decider screen (moment 2: approve or decline one request)
Slack card to the tool admin (and security for Tier 3):
- Top line: who, which tool, for what, how long they have waited.
- "This key could:" in plain words, with the dangerous actions flagged.
- Suggested narrower grant next to the request, one click.
- Context: purpose, duplicates found, the requester's existing keys and their last use, owner and fallback owner.
- Actions: "Approve narrower" (primary when a narrower option exists), "Approve as asked", "Decline" with a pick-list reason, "Open key record". No bulk approve.

## Other v1 views
- Key record (web): owner, fallback owner, purpose, scopes, tier, created, expires, last used, depends on, history of every decision.
- Legacy claim (Slack): "You probably own these 3 keys" with Keep (add purpose and expiry), Turn off, Not mine per key. Shows a key nobody has used for 200 days and a key with an important dependency.
- Expiry reminder (Slack): 14 days before, with last use and one-click renew.

## Data
All names, keys and numbers come from data/kestrel_data.json. Nothing typed by hand in the HTML.
