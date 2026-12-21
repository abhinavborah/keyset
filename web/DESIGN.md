# Design system: UI 2

A component-based app. Warm paper, one rounded panel, one green accent. Target pictures: briefs/ui2. Parts live in components/domain, the frame in components/shell, shadcn parts in components/ui (restyled once, so screens add no per-use styling).

## Tokens (app/globals.css)
- Colours: paper #faf8f3, panel #fffefb, ink #1c1b18, muted #67645b, line #e7e3d9, accent #0d5446, red #8f2f1d. Tier 1, 2, 3 and status each have a pale fill and a strong text colour (`bg-t1-bg text-t1`, `bg-ok-bg text-ok`).
- Radii: control 7px (`rounded-control`), card 11px (`rounded-xl`), panel 12px, tags `rounded-full`.
- Shadows: `shadow-card`, `shadow-control`, `shadow-primary`.
- Type: Newsreader only for the wordmark, page titles, card titles and grant titles (`type-title`, `type-section`, `type-wordmark`). Switzer 420 body, 530 for emphasis (`type-label`). Mono only for raw permission names (`type-code`). Never set a raw size, weight or family.
- Motion 120 to 200 ms, none with reduced motion. The app has one light theme and looks the same in light and dark system settings.

## Parts (props, one example each)
- `ToolLogo { tool, size? }`: `<ToolLogo tool="GitHub" />`. Unknown tool shows a neutral wrench.
- `PersonAvatar { name, size? }`: `<PersonAvatar name="Lucas Ferreira" />`.
- `PersonName { name, avatar?, size?, you?, empty?, emptyAlert? }`: `<PersonName name={k.owner} avatar />`. Adds "(you)" for the viewer.
- `TierBadge { tier, long? }`, `StatusBadge { status, who? }`: `<TierBadge tier="3" />`. Pills with a dot or icon.
- `CheckList { can, cannot?, tone? }`: `<CheckList can={["Read"]} cannot={["Write"]} />`. `tone="warn"` shows warnings.
- `GrantCard { grant, label, selected?, onSelect?, name? }`: a real radio option when `onSelect` is set. Give one choice one `name`.
- `Stepper { request }`: Asked, Tool admin, Security, Key ready with avatars and times.
- `EmptyState { art?, title, description?, action? }`: art is stamp, mailbox, key, hourglass, vault or padlock (104px, multiply, alt "").
- `PageHeader { title, description?, actions?, back? }`, `SectionHeading`: `<PageHeader title="Keys" actions={<Button>..</Button>} />`.
- `PageBody`: padded, scrolls, leaves room for the handoff bar.
- `SplitPage { list, detail, showDetail, onBack, listWidth? }`: panes scroll alone. On phones one pane shows, with a Back button.
- `SearchInput { value, onChange, placeholder?, shortcut? }`.
- `CountTabs { value, onChange, items: { value, label, count? }[] }`.
- `KeyIdentity { keyRecord, href? }` (logo, name, "Tool, id"), `FactRow { icon, children }`, `DateText { iso }`.
- `HandoffBar`: floating bar at the bottom centre of the panel with the next person's avatar and View as. `useHandoffOpen()` tells a screen it shows.
- Old parts still work until the screens move: `LedgerList`, `LedgerRow`, `GrantCompare`, `StatusTracker`, `HistoryList`, `KeyFacts`, `ScopeList`, `KeyRef`, `RiskMark`, `When`.

## Frame (components/shell)
- Desktop: sidebar 236px (wordmark linking to "/", nav with count badges, Inventory group, demo box with mock clock and Reset with confirm, account card that opens the "Viewing as" switcher), then the panel. No top bar.
- Phones: slim top bar with menu, page name and account avatar. The menu opens the sidebar as a sheet.
- Pages fill the panel. Split pages (Chat, Approvals) scroll inside their panes. Other pages use `PageBody`.

## Layout
- Widths 1360, 1024, 390. Targets are 44px on phones (globals.css sets min-height on controls).
- Page padding 34px, 20px on phones.

## Do
- Use the parts above. Take rules and numbers from the store (`canDo`, `ago`, `durationsFor`), never copy them.
- One green button per view. Icons from lucide-react, 1.75 stroke, 14 to 17px, always beside text or with an aria-label.
- Every control has hover, focus-visible, active and disabled states; add empty and error states where they can happen.

## Do not
- No red fill except the final confirm (`variant="danger"`). Decline and turn off use `variant="destructive"` (red text).
- No raw hex, size, weight or radius in a screen. No `dark:` styling.
- No invented numbers, people or facts.
- Do not put the handoff bar over a button: keep action bars inside the pane and use `PageBody` or `pb-[calc(1rem+var(--handoff-space,0px))]`.
