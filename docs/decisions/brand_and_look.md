---
type: Decision
title: "Brand and look: Keyset, graphite and public domain paintings"
description: "The name, mark, fonts, colours and landing page of the app, as chosen on 21 Dec 2026."
tags: [decision, brand, design]
generated: { by: claude-code/claude-sonnet-5-5, at: 2026-12-21T18:14:00Z }
---

# Brand and look: Keyset, graphite and public domain paintings

Decided 2026-12-21. This builds on visual direction A in [app architecture](app_architecture.md) and adds to it. It does not replace it. The current rules for parts, tokens and sizes are in `web/DESIGN.md`. If the two disagree, follow the code.

## Chosen by the user
- Colours: graphite, with green, red and blue accents. Green approves, red declines or warns, blue marks what is current or a link.
- Surfaces: premium gradients, fine grain and classical public domain paintings (option A).
- A landing page in front of the app.
- Type: Newsreader for titles and Switzer for body text.
- Name: Keyset. Line: "Every key has a sunset".
- The name is set in Gambarino. Melodrama and Gloock were rejected. Gloock was used in an earlier build.
- Mark: a flat seal with fourteen lobes, like sun rays, and a keyhole. A sun over water, a painted sun and two 3D brass renders were rejected.
- The painting inside the footer name stays still. A water reflection and scroll motion were rejected.
- No gold or navy filled bar on the landing page.
- The landing demo loops. It has a pause button.

## Chosen by the agent, not yet confirmed by the user
- Links on the right side of the landing bar, beside the button. The small survey in [tour libraries and navbars](../research/tour_libraries_and_navbars.md) shows the mark and name on the left. It does not say where the links go, so this is a design choice, not a finding.

## Not changed
Product rules stay as in [v1 scope](v1_scope.md), [decision roles](decision_roles.md) and [emergency path](emergency_path.md). The look does not change how a request moves.

## Addendum 2026-12-21: hero and footer, chosen by the user
- Hero painting: full width, clean end with large round bottom corners. A 280 px fade to white was built and rejected.
- Footer name: transparent letters with a hairline outline and a fine grid inside, upper part only. This replaces the painting inside the name.
- Changed on 2026-12-22 by the user: the hero painting ends in a straight line. The round corners were rejected after a look at the live page.

## Addendum 2026-12-22: content width, chosen by the user
- The landing page content is 1320 px wide (option B), up from 1200. The header bar before scrolling is 1280 px. The scrolled bar stays 1000 px. Options A 1200 and C 1440 were shown in a PDF; C was the agent proposal.

## Addendum 2026-12-22: hero, theme and app look (user choices)

- Hero key words: a highlighter (marker) stroke, not boxes; the hero text block was redone with it (study herohl, option 1 chosen by the agent under the user's grant; PDF in the swarm run folder).
- System, Light and Dark modes, asked for by the user; System is the default.
- First viewer Daniel Okafor; empty states use painting crops; the key record links to its claim.
- Details are in web/DESIGN.md, addendum of the same date.
