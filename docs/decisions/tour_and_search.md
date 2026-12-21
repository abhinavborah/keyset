---
type: Decision
title: "First-visit tour, search in long lists, Tier 1 duplicate"
description: "What the tour, the search and the Tier 1 duplicate rule do, and which parts the user has confirmed."
tags: [decision, tour, search, tiers]
generated: { by: claude-code/claude-sonnet-5-5, at: 2026-12-21T18:15:00Z }
---

# First-visit tour, search in long lists, Tier 1 duplicate

Decided 2026-12-21. Product rules stay in [decision roles](decision_roles.md) and [v1 scope](v1_scope.md). If this file and the code disagree, follow the code.

## Chosen by the user
- Search in every long list.
- A first-visit tour with a Skip button, built on an existing library.
- A Tier 1 request that has a duplicate and a reason goes to the tool admin.

## Chosen by the agent, not yet confirmed by the user
- The tour uses driver.js. It is MIT, has no dependencies and was updated on 2026-11-13. The two AGPL packages were set aside because of the licence. See [tour libraries and navbars](../research/tour_libraries_and_navbars.md).
- Search uses a fixed list of related words, not a language model. Reason: it works offline, gives the same result every time, and the app has no server. Limit: it only knows the words in the list.
- The Tier 3 narrowing rule. It is the rule recorded in [decision roles](decision_roles.md), which already says it awaits ratification by the user.
- The success metrics in [success metrics](success_metrics.md).

## Open
The user has not yet confirmed the four items above.
