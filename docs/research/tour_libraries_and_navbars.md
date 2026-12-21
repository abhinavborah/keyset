---
type: Research Note
title: "Tour libraries and landing navbars"
description: "Which product tour libraries exist on npm, their licences and upkeep, and what a sample of 2026 landing bars look like."
tags: [research, tour, navbar]
generated: { by: claude-code/claude-sonnet-5-5, at: 2026-12-21T18:16:00Z }
sources:
  - https://www.npmjs.com/package/driver.js
  - https://api.npmjs.org/downloads/point/last-week/driver.js
---

# Tour libraries and landing navbars

Checked 2026-12-21 with `npm view`. Feeds [tour and search](../decisions/tour_and_search.md).

## Tour libraries
| Package | Version | Licence | Last updated | Note |
|---|---|---|---|---|
| driver.js | 1.14.0 | MIT | 2026-11-13 | No dependencies. 4,036,618 downloads, 2026-12-14 to 2026-12-20. |
| react-joyride | 3.2.0 | MIT | 2026-07-09 | |
| nextstepjs | 2.3.0 | MIT | 2026-07-20 | Needs `motion` as a peer package. |
| onborda | 1.2.5 | MIT | 2024-12-22 | No update for two years. |
| intro.js | 8.7.0 | AGPL-3.0 | 2026-11-20 | Copyleft licence. |
| shepherd.js | 16.0.0 | AGPL-3.0 | 2026-11-11 | Copyleft licence. |

AGPL-3.0 is a copyleft licence, so the agent set those two aside (a judgement, not a legal opinion). driver.js has a permissive licence, no dependencies and a recent update.

## Landing bars
Source: pictures of the top of 24 landing pages of YC 2026 companies, taken on 2026-12-21 at 1360 px: agenticfabriq.com, agentmuxer.com, captain.dev, context.dev, corvera.ai, didit.me, ergodex.ai, grep.ai, hickory.co, hoplite.sh, inth.com, linzumi.com, orthogonal.com, palisade.run, primitive.dev, replicas.dev, roma.app, sazabi.com, sensor.dev, sentrial.com, theo.site, trident.security, tryscope.com, vorflux.ai. The company list came from the public YC directory data.

- Most have a small mark and the name on the left.
- Most have a few plain text links and one filled button on the right.
- The links sit in the centre, on the left or on the right. No place is clearly the rule.

A sample of 24 shows a common pattern. It does not show what works best.
