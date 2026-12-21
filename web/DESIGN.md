# Design system: A3

Operate mode. Direction: briefs/shell_direction_a3.md, render A3_final.png. Warm canvas, hairlines, an ink rule that opens every list, a plain-text gutter for ids and times. Light mode only. These rules bind every screen worker.

## Fonts (app/layout.tsx, app/globals.css)
Never set a size, weight, family or radius with a raw class. Use the utilities.
| Utility | Role |
|---|---|
| type-title | Page title. Newsreader 37px, 29px on phones, wrap balanced, max 19em |
| type-section | Section and grant titles. Newsreader 20px |
| type-wordmark | "Key requests" only |
| type-strong, type-label | Emphasis, Switzer weight 530 |
| type-regular | Weight 420. Body is Switzer 14px/1.5 |
| type-read | 15px reading text (page descriptions) |
| type-meta | 12.5px small text |
| type-id | 12.5px tabular figures: ids, counts, dates, times. Add text-muted-foreground |
| type-tag | 12px, inside tags |
| type-code | Fragment Mono 12px. ONLY raw permission names (admin:org) and the typed /newkey command |
The serif is only for the wordmark, page titles, section titles and grant titles. Never in tables, buttons, labels or messages. Mono is nowhere else.
Dates read as words ("yesterday", "129 days ago"). Use When (title attribute has the exact day; exact adds it as text in records).

## Colour tokens (globals.css :root)
Tailwind names only. canvas background #fffefb, paper (bg-paper, sidebar) #faf8f3, border #e7e3d9, input #d5d0c3, muted and hover and selected #f0eee4, foreground #1c1b18, muted-foreground #67645b, primary #0d5446, risk #8f2f1d.
- Accent (primary) only on the primary button, focus ring and link hover. One primary button per view. The active nav row is bg selected with ink text.
- Tier: t1, t2, t3 text on t1-bg, t2-bg, t3-bg. Emergency: text-em on bg-em-bg.
- Status is plain text: text-wait, text-ok, text-bad. No fills. No owner: text-noowner.
- text-risk marks a problem that needs action. Every pair is at least 5.09 to 1.

## Shape and space
4px grid. rounded-chip 4px (tags), rounded-control 5px (buttons, inputs, nav rows), rounded-panel 6px (popovers, dialogs only). Ledger areas have no radius and no box. Shadow only on popovers and dialogs. Controls 32px, table rows 38px, 44px touch targets on phones (globals.css).

## Lists and the gutter
A list opens with a 1px ink rule. Rows use hairlines. Every list, record, history and message starts with an 84px gutter holding the id or the time. On phones the gutter sits above the row. A selected row's fill runs 12px past the text on both sides (bg-selected with -mx-3 px-3).
```tsx
<LedgerList>
  <LedgerRow gutter={r.id} href="/approvals" trailing={<span className="type-meta">Open</span>}>
    <span className="type-label">{r.tool}</span> <TierBadge tier={r.tier} />
  </LedgerRow>
</LedgerList>
```
Tables keep the id in the first column at the same left edge, an ink rule under the header row, text-muted-foreground type-meta headers.

## Motion
140ms ease-out on state changes only (class motion-state). Nothing on page load. Reduced motion respected.

## Shell (components/shell)
Serif wordmark, sidebar in two groups split by a hairline with no labels and no icons, counts in plain figures. Top bar with plain-text controls: Viewing as, mock clock, Reset. Handoff bar. All wired in app/layout.tsx. Screens render only content.
- The handoff bar appears when an action leaves a request waiting on someone else. It watches state.requests, so change requests only through dispatch.

## Domain components (components/domain)
| Component | Props | Use |
|---|---|---|
| LedgerList, LedgerRow | gutter, children, trailing?, href? | Every list |
| TierBadge | tier, long? | Tag "Tier 2". long adds the risk words |
| StatusBadge | status, who? | Plain text, who adds ", Name" |
| RiskMark | risk | Red tag |
| PersonName | name, empty?, emptyAlert?, className? | Name with "(you)". Empty with emptyAlert is red |
| KeyRef | id, name? | Link to /keys/record?id= |
| ScopeList | scopes | Plain words per scope, risk marked, raw scopes in mono |
| GrantCompare | asked, narrower, id?, askedActions?, narrowerActions? | Id in the gutter, two columns under one ink rule, no box. Suggested side on paper. Actions go inside the columns |
| StatusTracker | request | Hairline with ticks, stage names, times in words |
| HistoryList | events | Newest first, time in the gutter |
| KeyFacts | keyRecord | Labels in the gutter |
| When | iso, exact? | The one date for all screens. Today shows the clock time, other days show words. Exact date and time in the title |
| PageHeader | title, lead?, description?, actions?, back? | Title states the work. lead is the leading part in the risk colour, only for a problem that needs action. back={{ label, href }} is a quiet link above the title on pages that open from a list |
| SectionHeading | children, className? | h2 with 40px above and 8px below, so it never sits glued to the list before it |
| EmptyState | title, description?, action? | One muted line in the ledger layout, gutter empty. Say what is true, then one next step as action |

## Rules for screen workers
1. Use components/ui and components/domain first. Add parts only under your own folder.
2. Titles state the work ("have no owner or no purpose on record"), not the page name.
3. Tier only through TierBadge, status through StatusBadge, people through PersonName, key ids through KeyRef.
4. No avatars, no icons in headings, no boxes inside boxes, no uppercase labels, no gradients.
5. Danger actions use variant destructive and say what happens.
6. At 390px lists stack. scrollWidth must equal clientWidth.
7. Keep the focus ring. Copy: short plain sentences, one word per thing. No em dashes, en dashes, double dashes or emojis.
8. Time comes from state.now through When or ago(), never Date.
9. Change data only with dispatch(Action). Empty states use EmptyState.
10. Do not edit layout.tsx, globals.css or the shell. Ask the orchestrator.

## Addendum 2026-12-21 (uifix)
- Grants: GrantCompare shows the short title (grant.title, else the sentence), the can list without the title, "Cannot:" as a muted label before the limits, then the raw permission in mono. Without an id the gutter column is dropped.
- Ghost buttons at the right end of a ledger row or a page header sit 10px out (-mr-2.5), so the text ends on the rule. LedgerRow trailing and PageHeader actions do this for the last ghost button. Other places add -mr-2.5 themselves.
- HandoffProvider (in the shell) holds the handoff. useHandoffOpen() is true while the bar shows: keep one primary button, so make your own primary secondary.
- ScopeList takes sensitivity (the key's data_sensitivity). Pass it for any key, so a public target does not show "sensitive data".
- Phones: every control is 44px high. Row links put the whole row in one link: do not put KeyRef or a button inside such a row.
