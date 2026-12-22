# Design system: UI 2

A component-based app. White panels in a dusk gradient frame, with public domain paintings on the landing page, Home and the 404 page. Target pictures: briefs/ui2. Parts live in components/domain, the frame in components/shell, shadcn parts in components/ui (restyled once, so screens add no per-use styling).

## Tokens (app/globals.css)
- Colours (21 Dec 2026, chosen by the user): Graphite. Panel #ffffff, ink #14161b, muted #5a5f6b, line #e4e6eb. Blue #3257e0 marks what is current, selected or a link. Green #11734a approves. Red #b3261e declines, turns off or warns. Amber #8a5300 waits. Tier 1, 2, 3 and status each have a pale fill, a strong text and a dot. Use tokens, never hex values.
- Surfaces: `dusk` (frame gradient with grain), `night` (key tile), `sheen` (light on pills and avatars), `wash` (coloured notices), `grain` (over a picture). Work areas stay white: no texture behind a table, a form or body text.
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
- One filled button per view: ink for normal work, green only to approve a request, red fill only for the final confirm of a decline or turn off. Icons from lucide-react, 1.75 stroke, 14 to 17px, always beside text or with an aria-label.
- Every control has hover, focus-visible, active and disabled states; add empty and error states where they can happen.

## Do not
- No red fill except the final confirm (`variant="danger"`). Decline and turn off use `variant="destructive"` (red text).
- No raw hex, size, weight or radius in a screen. No `dark:` styling.
- No invented numbers, people or facts.
- The handoff bar is the last row of the panel, in the normal flow. It needs no spacing from a screen.

## Paintings (public/paintings)

All are in the public domain. The files come from Wikimedia Commons, cropped and saved as WebP.

| File | Painting | Period | Used on |
|---|---|---|---|
| lorrain_seaport | Claude Lorrain, Seaport at Sunset, 1639, Louvre | Baroque | Landing. A small WebGL shader moves the water. |
| perugino_keys | Pietro Perugino, Delivery of the Keys, about 1481, Sistine Chapel | Renaissance | Landing, the part about the key record |
| turner_temeraire | J. M. W. Turner, The Fighting Temeraire, 1839, National Gallery | Romantic | Home banner |
| friedrich_wanderer | Caspar David Friedrich, Wanderer above the Sea of Fog, about 1818, Hamburg | Romantic | 404 page |

`Painting` in components/art draws them. The shader stops off screen, does not run with reduced motion, and leaves the still picture in place if WebGL fails.

## Motion (app/globals.css, bottom)

Short, mostly once, only on things that change or that you point at. `enter` and `stagger` bring content in. `lift` raises a card you point at. `pop` and `draw` play when a step is done. `halo` pulses twice on the person a request waits on. `drift`, `settle` and `sink` move the paintings. `reveal` follows the scroll position. All of it is off when the system asks for less motion. The landing page scrolls with Lenis (MIT). The app keeps normal scrolling.

## Images

All pictures are WebP. Each painting has a small file for phones (`_sm`). Logos and the tab icon are SVG.

## Landing bar, footer and mark
- `BrandMark` (`components/brand-mark.tsx`, chosen by the user on 21 Dec 2026): a flat seal with fourteen lobes, like sun rays, and a keyhole. One colour, the colour of the text next to it. Never gold, never a picture, no tile behind it. The tab icon is the same shape and turns light in a dark browser.
- `SiteHeader`: mark and name on the left; Product, How it works, Old keys and one button on the right. No box over the painting. After 24 px of scroll it becomes a narrower white bar that floats. "Product" opens a menu with the five app pages and one painting. Radix NavigationMenu, so it works with the keyboard. No gold and no filled navy bar.
- Landing hero: the painting runs from edge to edge and ends in a straight line, with no round corners (the user rejected them). The product picture overlaps that edge. No fade to white: dark paint that fades to a light page looks like fog, and the user rejected it on 21 Dec 2026. On phones a dark layer keeps white text at 4.5 to 1 or better.
- `SiteFooter`: ink with paper grain (`nightfall`). A two-line closing line, one quiet link and one white button; a rule; one row with a sentence and real links only; then the name from edge to edge (`WideWordmark` measures the letters, so any name fits). Letters are transparent: a hairline outline that fades towards the cut, with a fine grid inside. Only the upper 58 percent shows; the page edge cuts the rest. Put `vector-effect` on each line, not on the group, or the lines get thick. No painting inside the name, no scroll motion, reflection, water, glow or horizon line: the user rejected them on 21 Dec 2026. Picture credits are on `/credits`.
- The product name comes from `lib/brand.ts` only.
- Name: Keyset (key + sunset). Set only in Gambarino (Fontshare, free licence, `app/fonts`, `type-wordmark`), chosen by the user on 21 Dec 2026. Use Gambarino for nothing else. Tried and dropped: Melodrama (its thin "t" read as an "l") and Gloock. Line: "Every key has a sunset."
- Hero grain: `film` (`public/film.webp`, seamless, overlay blend at 0.18). Do not go above 0.25: it dirties the ropes and dulls the sunset.
- Filled buttons have one edge: no border colour and no inner light line (`bg-origin-border`, transparent border). Two edges on one curve look jagged at the corners. Controls use a 10 px radius.
- Long lists (over about 10 items) always have a search field. Use `Picker` (`components/domain/picker.tsx`) in forms and `score` (`lib/search.ts`) to filter a page. It finds starts of words in any order, one small typo, and related words (billing finds Stripe).
- Tour: `components/shell/tour.ts`, on driver.js (MIT). It starts on the first visit to Home, has Skip, Back and Escape, and opens again from the demo box. A target has a `data-tour` name; a step without a visible target is left out.

## Addendum 2026-12-22: decisions of 22 Dec

Earlier lines stay for history. Where they disagree, this addendum holds.

- Theme: System, Light and Dark. The switch is in the sidebar (also the phone menu) and in the landing footer; System is the default. Class `dark` on html, set by an inline script in head before paint (`components/theme-script.ts`), so there is no flash of the wrong theme. Every token in `:root` has a `.dark` value in `app/globals.css`. This replaces "one light theme" and "No `dark:` styling": screens still use tokens only, and the `dark:` classes inside `components/ui` follow the class. Text 4.5:1, large figures 7:1 in both modes.
- Hero: the same in both modes, with fixed tokens `--hero-on`, `--hero-marker`, `--hero-cream`. The key words "owner" and "end date" get a felt-tip marker stroke drawn once from left to right (`components/landing/hero-marks.css`), no box or border. Title in a warm cream. Other studied options are kept in the git tag `herohl-study`.
- Page header (`PageHeader`, components/domain/page.tsx): one pattern. A page with a count shows one large figure, in ink, 56 to 80 px, with the whole after a slash in grey (19/32). Red only for a risk count. With a count of 0 the title says all is well and shows no figure. Lists without a count (Chat, Approvals) use the plain serif title.
- Share line: under the Keys figure, one line in several colours splits the gap by kind (no owner, no purpose, both).
- Long lists use pages (`components/domain/pager.tsx`): the bar is 48 px with a 12 px gap; a list measures its room and turns it into a page size; 6 rows on phones.
- Sort headers (`components/domain/sort-head.tsx`): every sortable column shows a muted mark at rest and has three states, none, ascending, descending, with `aria-sort`. Column widths do not move when sorting.
- Empty states: small muted crops of the paintings, about 104 px, one per state. The 3D icons in public/art are no longer used.
- First viewer: Daniel Okafor, who decides as GitHub tool admin. Account cards show the decision role first ("Slack and GitHub tool admin").
- Tour: "Show the tour" runs a short tour of the page you are on. Only Home starts one by itself on the first visit.
- Scrollbar: an overlay thumb that shows only while scrolling, over the landing page and the app scrollers; no strip at rest.
- Content width 1320 px on the landing page (header 1280); app page content up to 1240 px.
- Landing page (22 Dec, the user): always light, whatever the stored mode. The head script skips dark on "/", and `ThemeRoute` in the root layout applies the theme again after each client-side page change. The footer has no theme switch; the choice is only in the app sidebar ("Theme" row with a small menu).
- Dark palette (22 Dec, the user said the blue looked generic): "linen" accent `#e3d3b8` on warm umber neutrals (background `#13110f`, card `#1b1815`, text `#efeae2`, selected row `#2a231b`, dark button `#3b342b`). No new hue, so it cannot be mistaken for the ok, wait or bad colours. Inline links (`a.text-primary`) carry an underline in dark, because linen is close to the text colour. Studied alternatives on branches `darkhue-2` (iris) and `darkhue-3` (verdigris); PDF in the swarm run folder. Light mode keeps its blue.
- Approvals (22 Dec, the user): one split layout on every tab, so switching For you, Waiting and Decided never moves the tabs. With no requests, the list says "No requests here." and the empty state (painting crop, title, action) sits centred in the detail pane; on phones it sits in the list.
- Tour offer (22 Dec, the user: reviewers could miss "Show the tour"): the first time each app page opens, a small dialog asks "A short tour of <page>?" with one line on what the page is for, and Show me (focused), Not now, Do not offer tours. Each page is offered once (`keyset-tours` in localStorage); `keyset-tour` set turns all offers off. "Show the tour" in the menu still starts it at any time. Home no longer starts its tour by itself. This replaces the "Tour" line above.
- Page width (22 Dec, the user saw a blank strip on the right on wide screens): app page content is up to 1440 px and centred in the panel (`PageBody`). This replaces "up to 1240 px" above. Approvals and Chat use the full panel as before.
