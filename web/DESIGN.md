# Design system: calm light console

Operate mode. White canvas, hairline borders, compact rows, one teal accent. Light mode only. Layout ideas only from other products: no logo, name or artwork.

## Tokens (app/globals.css)
Use the Tailwind names, never raw colours.
| Token | Use |
|---|---|
| background, foreground | Page and text |
| muted, muted-foreground | Quiet fills, secondary text (6:1 on white) |
| border, input | Hairlines, field borders |
| primary | The ONE teal. Primary button, active nav, focus ring, links. Nothing else |
| sidebar-accent | Pale teal for the active nav row and the narrower grant |
| t1 / t2 / t3 (+ -bg) | Tier 1 grey, tier 2 amber, tier 3 red |
| em (+ -bg) | Emergency keys, violet |
| wait / ok / bad (+ -bg) | Status: waiting on someone (blue), done (green), declined (red) |
| destructive | Destructive buttons only |

Risk is never teal. Tier and status always carry words, not only colour.

## Type
Fonts and values are set in globals.css tokens only. Components use these utilities, never raw size, weight, family or radius classes.
| Utility | Role |
|---|---|
| type-title | Page title (display face) |
| type-strong | Section titles, names that need weight |
| type-label | Medium weight labels and names in rows |
| type-meta | Small meta, chips, captions |
| type-overline | Small uppercase group label |
| type-id | Ids, scopes, targets (mono) |
Radius utilities: rounded-chip, rounded-control, rounded-panel. Numbers use tabular figures (set on body).

## Space and shape
- Page padding px-4 md:px-8, max width 6xl, set by the shell. Do not add another wrapper or another main.
- Spacing: 4, 8, 12, 16, 24. Row padding px-3 py-2.5. Section gap mb-7.
- Radius: rounded-chip for chips, rounded-control for buttons and inputs, rounded-panel for lists and cards.
- A list is one bordered box with divide-y. No card inside a card. No shadows, no gradients, no glass.
- Motion: none beyond hover colour. Reduced motion is respected globally.

## Shell (components/shell)
Sidebar (drawer under 768px), top bar, viewer switcher, mock clock menu, reset dialog, handoff bar. All wired in app/layout.tsx. Screens render only their content.
- Handoff bar: appears by itself when an action leaves a request waiting on someone else. Screens need no code for it. It watches state.requests, so always change a request through dispatch.
- Nav counts come from waitingOn(state, viewer): Approvals and Claims.
- Skip link goes to #content.

## Domain components (components/domain)
All take data from lib/types.ts.
| Component | Props | Use |
|---|---|---|
| TierBadge | tier, short? | Chip with tier words. short drops the risk words |
| StatusBadge | status: RequestStatus or KeyStatus | Chip with status words |
| RiskMark | risk: string | Small red chip, for example "high risk" |
| PersonName | name, empty?, avatar?, className? | Name, adds "(you)" for the viewer. Empty name shows `empty` |
| KeyRef | id, name? | Link to /keys/record?id= |
| ScopeList | scopes: string | Plain words per scope, risk marked, raw scopes in mono |
| GrantCompare | asked, narrower | Asked for next to the narrower grant. narrower null shows the ask alone |
| StatusTracker | request | Step bar, who acts now, target time. Picks emergency, reuse or normal steps |
| HistoryList | events | Newest first, with actor and mock-clock age |
| KeyFacts | keyRecord | Two-column facts of one key |
| PageHeader | title, description?, actions? | Title row of every page |
| EmptyState | title, description?, action? | Dashed box when a list is empty |

Also exported: initials(name) from people.tsx.

## Rules for screen workers
1. Use components/ui and components/domain first. Add screen parts only under your own folder.
2. Show a tier or status only through TierBadge or StatusBadge. Never write your own coloured text for risk.
3. Show a person only through PersonName. Show a key id only through KeyRef.
4. Primary button: one per view. Teal is for that, active nav and focus. Secondary actions use variant outline or ghost.
5. Danger actions (turn off a key, decline) use variant destructive and say what happens in the label.
6. Tables and lists: compact rows, hairlines, no zebra. At 390px lists become stacked rows, not sideways scroll. Check scrollWidth equals clientWidth.
7. Every control has a visible focus ring (global outline already set). Do not remove it. Touch targets stay near 32px or more.
8. Copy: short plain sentences, one word per thing (key, request, tier, tool admin, owner, fallback owner, narrower grant, claim). No em dashes, en dashes, double dashes or emojis.
9. Never read time from Date. Use state.now and ago(state, iso).
10. Change data only with dispatch(Action). Do not keep copies of requests or keys in local state.
11. Loading is not a state: the store is in memory. Empty is: always use EmptyState.
12. Do not edit app/layout.tsx, globals.css or the shell. Ask the orchestrator.

## Verify
npm run typecheck, npm run lint, npm run build. Serve out/ and look at 1280 and 390px. No sideways scroll. Text contrast 4.5 to 1 or more.
