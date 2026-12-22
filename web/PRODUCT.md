# Product

Inferred from docs/decisions by the orchestrator, 2026-12-21. The user approved the app structure, stack and visual direction A.

## Platform
web

## Register
Operate: people complete a task here. Scanning speed, consistency and restraint lead.

## Users
- Requester: an engineer or analyst who needs an API key, often in a hurry. Job: get a key that works, know who decides and when.
- Tool admin: an engineer with other work. Job: decide one request in under a minute, with the risk in plain words.
- Security person (3 in the company): second decider for high-risk requests, reviewer of emergency keys.
- Key owner: answers whether a key is still needed.
- Evaluator: opens the link once, with no sign-in and no help. Must find the 4 hard cases in a minute.

## Purpose
Every key has a named owner, a purpose and an end date. Low-risk requests get a key in minutes; risky ones get a person who can see what the key could do.

## What makes it different
The app says what a key could do in plain words, suggests a narrower grant, and offers reuse before a new key. The requester never picks a risk tier.

## Constraints
- Static export, no server, no sign-in, mock data only.
- Names, keys and numbers come only from the seed data.
- Light mode only. Works at 390px and 1280px. WCAG 2.2 AA. Reduced motion respected.
- Copy: simple technical English, short sentences. No em dashes, double dashes or emojis. No hype.
- No logos of real companies. Tool names appear as text.

## Terms
Key, request, tier, tool admin, owner, fallback owner, reuse, narrower grant, claim, emergency key. One word per thing.

## Addendum 2026-12-22: tool logos

The user approved tool logos in the app (see docs/decisions/app_architecture.md). The line above, "No logos of real companies. Tool names appear as text", no longer holds for tool logos. The tool name is still written next to each logo.

## Addendum 2026-12-22: theme

The app and landing page now have System, Light and Dark modes (the user asked for it on 22 Dec 2026). The line "Light mode only" above no longer holds. The other limits in that line stay.
