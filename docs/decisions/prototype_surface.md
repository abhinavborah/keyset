---
type: Decision
title: "Prototype surface: Slack plus a web key record"
description: Where requesters and deciders act, and what the prototype mocks.
tags: [decision, prototype]
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-20T21:54:07Z }
---

# Prototype surface: Slack plus a web key record

Decided by the user at Gate A, 2026-12-21.

## Decision
Hybrid. Requesters start with a Slack command that opens a short form. Deciders act on a Slack message card. Each key has a web "key record" page with owner, purpose, scopes, tier, expiry, last used and history. Turn-off and the legacy claim flow also run from Slack messages that link to the key record.

## Prototype
- One self-contained HTML file with inline CSS and JS, mocking Slack screens and the web key record. No sign-in, and no build step for the viewer; one inlining script makes the file.
- Content comes from the mock data (Table A, Table B).
- Hosting: Netlify with a neutral, unguessable site name and a noindex meta tag. No public GitHub repo, since the assignment is confidential. The user makes the link public and tests it in a private window.
- Fallback: a walkthrough video of 3 minutes or less.
