---
type: Research Note
title: "Design references for the prototype app"
description: "What high-end product sites use for type, shape and colour, and the type system chosen from four rendered options."
tags: [research, design, typography]
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-21T15:14:32Z }
---

# Design references for the prototype app

Checked 2026-12-21. Feeds [the app architecture](../decisions/app_architecture.md), direction A.

## Fonts found in the page CSS
| Site | Fonts |
|---|---|
| opal.dev | Aspekta, Fragment Mono, Geist Mono, Inter |
| mercury.com | Arcadia, Arcadia Display, Tiempos Headline, IBM Plex Mono |
| stripe.com | Söhne, Source Code Pro |
| attio.com | Inter, Inter Display, Tiempos Text, JetBrains Mono |
| ramp.com | Lausanne, IBM Plex Sans, IBM Plex Mono |
| resend.com | ABC Favorit, Domaine, Inter, Commit Mono |
| oleria.com | Manrope |

A font in the CSS is not proof of where it is used.

## Shared patterns (styles.refero.design notes on Attio, Mercury, Stripe, Cursor, Vercel)
- In-between weights (about 360 to 530) in place of regular and bold.
- Letter-spacing tightens as size grows.
- A mono face for ids, labels and metadata.
- Corners of 4 to 7px on controls, hairline borders, very few shadows.
- One accent colour, used rarely.

## Awwwards
The Technology category shows mostly marketing pages led by artwork. It gave little for a console with tables and forms.

## Options rendered on our own Keys screen
| Option | Fonts | Result |
|---|---|---|
| A1 | Schibsted Grotesk, Spline Sans Mono | Rejected: wide gaps around full stops with tabular figures |
| A2 | Mona Sans with semi-condensed headings, Sometype Mono | Used for the first build, then replaced |
| A3 | Newsreader headings, Switzer, Fragment Mono | Chosen by the user on 2026-12-21, then improved: statement titles, warmer tones, mono only for permission names |
| A4 | Special Gothic, Reddit Mono | Good second choice |

Mona Sans, Sometype Mono, Special Gothic and Reddit Mono are served by Google Fonts and can be self-hosted by next/font at build time.
