# Design system: Instrument

Operate mode. Direction file: briefs/shell_direction.md, render A2.png. White canvas, hairlines, one teal accent, a mono ledger gutter. Light mode only. No logo, name or artwork from other products. These rules bind every screen worker.

## Fonts (app/layout.tsx, app/globals.css)
Mona Sans variable with the wdth axis for text and headings. Sometype Mono 400 and 500 for ids, dates, times, counts, scopes, table headers, nav group labels. Never set a size, weight, family or radius with a raw class. Use the utilities:
| Utility | Role |
|---|---|
| type-title | Page title. 30px, stretch 88%, weight 580, tracking -0.018em. 26px on phones |
| type-section | Section title and wordmark. 16.5px, same face as the title |
| type-read | 15px reading text (page descriptions) |
| type-strong, type-label | Emphasis, weight 530. Never 600 or 700 |
| type-regular | Weight 420 (body) |
| type-meta | 12.5px secondary text |
| type-id | Mono 12px: key ids, request ids, dates, times, counts, scopes, field labels in the gutter |
| type-group | Mono 12px muted: nav group labels and table headers. Sentence case, no uppercase |
Body is 13.5px/1.45, weight 420, tabular figures. Text in the console never goes below 12px.

## Colour tokens (globals.css :root)
Use Tailwind names only. ink foreground #101717, muted-foreground #596464, border #e2e6e6, sidebar #f6f8f8, selected / sidebar-accent #dff0ef, primary #006d6a.
- Accent (primary) appears only on: the primary button, the active nav row, link hover, focus ring. One primary button per view.
- Tier: t1, t2, t3 (text) with t1-bg, t2-bg, t3-bg. Emergency: text-em on bg-em-bg (white on red).
- Status is plain text: text-wait (ink), text-ok, text-bad. No fills.
- No owner: text-noowner (red text, no fill).
Checked contrast, all at least 5.2 to 1.

## Shape and space
4px grid. rounded-chip and rounded-control are 6px, rounded-panel is 8px. Nothing larger. Hairlines carry structure. Shadow only on popovers and dialogs. Controls 32px, table rows 38px, 44px touch targets on phones (set in globals.css). Page padding set by the shell.

## The ledger gutter
Every list, record, history and message starts with an 84px mono gutter that holds the id or the time. On phones the gutter sits above the row. Use LedgerList and LedgerRow. Do not build your own row layout.
```tsx
<LedgerList>
  <LedgerRow gutter={r.id} href="/approvals" trailing={<span className="type-meta">Open</span>}>
    <span className="type-label">{r.tool}</span> <TierBadge tier={r.tier} />
  </LedgerRow>
</LedgerList>
```
A chat message uses the time in the gutter. A table keeps the id in its first column, mono, at the same left edge.

## Motion
140ms ease-out on state changes only (class motion-state): row selection, panel open, tracker step. Nothing on page load. Reduced motion is respected globally.

## Shell (components/shell)
Wordmark, sidebar (no icons, counts in mono, drawer under 768px), top bar with Viewing as, mock clock menu and Reset, and the handoff bar. All wired in app/layout.tsx. Screens render only content.
- The handoff bar appears when an action leaves a request waiting on someone else. It watches state.requests, so change requests only through dispatch.
- Nav counts come from waitingOn(state, viewer). Skip link goes to #content.

## Domain components (components/domain)
| Component | Props | Use |
|---|---|---|
| LedgerList, LedgerRow | gutter, children, trailing?, href? | Every list. Gutter is the id or time |
| TierBadge | tier, long? | Tag with "Tier 2". long adds the risk words |
| StatusBadge | status, who? | Plain text. who adds ", Name" |
| RiskMark | risk | Red tag, for example "sensitive data" |
| PersonName | name, empty?, emptyAlert?, className? | Name with "(you)". Empty with emptyAlert is red |
| KeyRef | id, name? | Link to /keys/record?id=, hover goes teal |
| ScopeList | scopes | Plain words per scope, risk marked, raw scopes in mono |
| GrantCompare | asked, narrower | One bordered panel split by a hairline. Right side is the narrower grant |
| StatusTracker | request | One hairline, ticks, stage names, mono times. Current stage in ink |
| HistoryList | events | Newest first, time in the gutter |
| KeyFacts | keyRecord | Labels in the gutter |
| PageHeader | title, description?, actions? | Title states the work |
| EmptyState | title, description?, action? | Dashed panel |

## Rules for screen workers
1. Use components/ui and components/domain first. Add parts only under your own folder.
2. Page titles state the work ("3 keys have no owner", "Nothing waits on you"), not the page name.
3. Tier only through TierBadge. Status only through StatusBadge. People only through PersonName. Key ids only through KeyRef.
4. No avatars, no icons in headings, no card inside a card, no uppercase labels, no gradients.
5. Danger actions use variant destructive and say what happens in the label.
6. At 390px lists become stacked rows. scrollWidth must equal clientWidth.
7. Keep the focus ring. Copy: short plain sentences, one word per thing. No em dashes, en dashes, double dashes or emojis.
8. Time comes from state.now and ago(state, iso), never Date.
9. Change data only with dispatch(Action). Empty states always use EmptyState.
10. Do not edit layout.tsx, globals.css or the shell. Ask the orchestrator.
