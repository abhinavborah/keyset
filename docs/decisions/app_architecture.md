---
type: Decision
title: "Prototype app: Next.js, one app with real state"
description: "Structure, stack and visual direction of the prototype app that replaces the step-by-step wireframe."
tags: [decision, prototype, architecture]
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-21T15:06:10Z }
---

# Prototype app: Next.js, one app with real state

Decided by the user, 2026-12-21: a proper app instead of fixed flows, built with Next.js and shadcn, in visual direction A. This replaces the "Frame" section of [prototype screens](prototype_flows.md) and the one-file rule in [prototype surface](prototype_surface.md). Product rules do not change: [decision roles](decision_roles.md), [emergency path](emergency_path.md) and [v1 scope](v1_scope.md) still win.

## Structure
| Area | Route | What it does |
|---|---|---|
| Home | / | What waits on the viewer, their requests, their keys, and the "4 requests to try" panel |
| Chat | /chat | Slack-style: /newkey form, Keybot messages, decision cards, #security-review |
| Approvals | /approvals | Inbox of requests and emergency reviews, one decision at a time, no bulk approve |
| Keys | /keys | All 32 keys with search and filters |
| Key record | /keys/record?id= | One key: owner, purpose, scopes, tier, expiry, last use, history, turn off, set owner |
| Claims | /claims | Existing keys with no owner: keep, turn off, or not mine |

- "Viewing as" switches the person. No sign-in. After each action the app offers to switch to the person who acts next.
- State lives in the browser (sessionStorage) with a mock clock. Reset restores the seed data. Nothing is sent anywhere.
- Seed data is a copy of data/kestrel_data.json, made before each build.
- A web approvals inbox is new. The chat card stays, and both run the same action.

## Stack
Next.js static export (web/out), React, Tailwind 4, shadcn. No server and no database. Checked 2026-12-21 with a starter build: it exports and needs no server at run time.

## Visual direction A: calm light console
White canvas, thin borders, compact tables, one teal accent, light mode only. References: oleria.com product shots (grouped left sidebar, pale active row) and attio.com (restraint, density). Layout ideas only: no logo, name or artwork from either.

## Rules added after the wave 10 review
- Security can approve what the tool admin approved, or less. A wider grant goes back to the tool admin.
- The reuse request shows the owner's time limit and where it goes next.
- An emergency review cannot be closed while the related key has no owner.
- Pause text says the key is paused for 14 days, then turned off.

## Left out
Metrics dashboard, bulk approve, discovery scanning, dark mode, expiry reminder screens. See [v1 scope](v1_scope.md).

## Fallback
prototype/dist/index.html stays until the app passes its review.

## Addendum 2026-12-21: look and routes

- The user chose type option A3 (Newsreader headings, Switzer, warm paper tones) in an improved version. It replaces the teal accent and the A2 fonts.
- The user rejected the first build because it was text between lines without real components. The app now uses cards, tabs, tables, avatars, tool logos and icons, after four screens the user approved.
- `/` is a landing page with one button that opens the app. The app Home moved to `/home`.
- Radix Themes was checked and rejected: closed styling, 812 KB of CSS without layers. Radix Primitives are already in use through shadcn.
- Illustrations on empty pages come from thiings.co. Their free licence allows non-commercial use with a visible credit, so the landing footer names them.
