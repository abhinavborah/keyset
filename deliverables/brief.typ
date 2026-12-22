#set document(title: "Requesting API keys at Kestrel")

#let ink = rgb("#14161b")
#let muted = rgb("#5a5f6b")
#let hair = rgb("#e4e6eb")
#let blue = rgb("#3257e0")
#let tiers = (
  "1": (fg: rgb("#17693f"), bg: rgb("#e6f5ec")),
  "2": (fg: rgb("#8a5300"), bg: rgb("#fdf1d8")),
  "3": (fg: rgb("#b3261e"), bg: rgb("#fdeae8")),
  "Emergency": (fg: rgb("#b3261e"), bg: rgb("#fdeae8")),
)
#let mark-svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path fill='#14161b' fill-rule='evenodd' d='M12.0 0.7L12.4 0.7L12.8 0.8L13.2 1.0L13.6 1.2L14.0 1.4L14.3 1.7L14.8 1.6L15.2 1.6L15.7 1.5L16.1 1.6L16.5 1.7L16.9 1.8L17.3 2.0L17.6 2.3L17.9 2.6L18.2 3.0L18.4 3.4L18.6 3.8L19.0 3.9L19.4 4.0L19.8 4.2L20.2 4.4L20.5 4.6L20.8 5.0L21.1 5.3L21.3 5.7L21.4 6.1L21.5 6.5L21.5 7.0L21.5 7.4L21.8 7.7L22.2 8.0L22.5 8.3L22.7 8.7L22.9 9.1L23.0 9.5L23.1 9.9L23.1 10.3L23.0 10.8L22.9 11.2L22.7 11.6L22.6 12.0L22.7 12.4L22.9 12.8L23.0 13.2L23.1 13.7L23.1 14.1L23.0 14.5L22.9 14.9L22.7 15.3L22.5 15.7L22.2 16.0L21.8 16.3L21.5 16.6L21.5 17.0L21.5 17.5L21.4 17.9L21.3 18.3L21.1 18.7L20.8 19.0L20.5 19.4L20.2 19.6L19.8 19.8L19.4 20.0L19.0 20.1L18.6 20.2L18.4 20.6L18.2 21.0L17.9 21.4L17.6 21.7L17.3 22.0L16.9 22.2L16.5 22.3L16.1 22.4L15.7 22.5L15.2 22.4L14.8 22.4L14.3 22.3L14.0 22.6L13.6 22.8L13.2 23.0L12.8 23.2L12.4 23.3L12.0 23.3L11.6 23.3L11.2 23.2L10.8 23.0L10.4 22.8L10.0 22.6L9.7 22.3L9.2 22.4L8.8 22.4L8.3 22.5L7.9 22.4L7.5 22.3L7.1 22.2L6.7 22.0L6.4 21.7L6.1 21.4L5.8 21.0L5.6 20.6L5.4 20.2L5.0 20.1L4.6 20.0L4.2 19.8L3.8 19.6L3.5 19.4L3.2 19.0L2.9 18.7L2.7 18.3L2.6 17.9L2.5 17.5L2.5 17.0L2.5 16.6L2.2 16.3L1.8 16.0L1.5 15.7L1.3 15.3L1.1 14.9L1.0 14.5L0.9 14.1L0.9 13.7L1.0 13.2L1.1 12.8L1.3 12.4L1.4 12.0L1.3 11.6L1.1 11.2L1.0 10.8L0.9 10.3L0.9 9.9L1.0 9.5L1.1 9.1L1.3 8.7L1.5 8.3L1.8 8.0L2.2 7.7L2.5 7.4L2.5 7.0L2.5 6.5L2.6 6.1L2.7 5.7L2.9 5.3L3.2 5.0L3.5 4.6L3.8 4.4L4.2 4.2L4.6 4.0L5.0 3.9L5.4 3.8L5.6 3.4L5.8 3.0L6.1 2.6L6.4 2.3L6.7 2.0L7.1 1.8L7.5 1.7L7.9 1.6L8.3 1.5L8.8 1.6L9.2 1.6L9.7 1.7L10.0 1.4L10.4 1.2L10.8 1.0L11.2 0.8L11.6 0.7ZM12 5.7a3.9 3.9 0 0 1 1.95 7.28l1.75 5.3h-7.4l1.75-5.3A3.9 3.9 0 0 1 12 5.7Z'/></svg>"
#let mark(h) = image(bytes(mark-svg), height: h)
#let sans = "Switzer"
#let serif = "Newsreader 16pt"
#let tight(body) = text(features: ("tnum",), body)

#let soft = rgb("#f4f5f8")
#let bluebg = rgb("#eaeffd")
#let chip(t) = {
  let c = tiers.at(t)
  box(fill: c.bg, radius: 99pt, clip: false, inset: (x: 5pt, y: 1.8pt), baseline: 1.6pt, {
    box(width: 4.6pt, height: 4.6pt, radius: 50%, fill: c.fg, baseline: 0.3pt)
    h(3.4pt)
    text(fill: c.fg, weight: 530, box(t))
  })
}
#let ai-line = [AI use: I used Claude for research, mock data, drafting and the prototype code; the decisions are mine.]
// The AI line sits in the last page footer, under the page number row, so it is the last text in the file.
#set page(paper: "a4", margin: (x: 1.65cm, top: 1.2cm, bottom: 1.95cm), footer-descent: 0.4cm,
  footer: context [
    #set text(size: 7.5pt, fill: muted)
    #line(length: 100%, stroke: 0.5pt + hair)
    #v(-0.3em)
    Keyset, page #counter(page).display()
    #if counter(page).get().first() == counter(page).final().first() {
      v(0.15em)
      text(size: 8.5pt, fill: ink, ai-line)
    }
  ])
#set text(size: 9.5pt, font: sans, weight: 420, lang: "en", fill: ink, features: ("tnum",))
#set par(justify: false, leading: 0.62em, spacing: 0.68em)
#show strong: set text(weight: 560)
#show raw: set text(font: "Fragment Mono", size: 7.8pt)
#show regex("\d+ of 32|\b\d+(\.\d+)?%|[RK]-\d{3}"): set text(weight: 560)
#set list(spacing: 0.45em, marker: text(fill: muted)[•], body-indent: 0.55em)
#set enum(spacing: 0.55em, body-indent: 0.7em, numbering: n => text(fill: blue, weight: 600)[#n.])
#set table(inset: (x: 4.5pt, y: 3.5pt), stroke: (x, y) => (bottom: 0.4pt + hair), align: top + left,
  fill: (x, y) => if y == 0 { soft })
#show table: set text(size: 9pt)
#show table.cell.where(y: 0): set text(fill: muted, weight: 530)

// Section: a pill label (number and name, the name the checker reads) and a one-line serif claim.
#let section(n, name, claim) = block(above: 1.5em, below: 0.85em, sticky: true, {
  box(fill: bluebg, radius: 99pt, inset: (x: 6pt, y: 2pt), text(size: 7.8pt, weight: 560, fill: blue)[#n #name])
  v(0.2em)
  text(font: serif, size: 14.5pt, weight: 500, claim)
})
#let fig(n, label) = block(width: 100%, height: 70pt, inset: (x: 5.5pt, y: 6pt), stroke: 0.5pt + hair, radius: 5pt, {
  text(font: serif, size: 16.5pt, weight: 500, fill: blue, box(n))
  v(0.35em)
  par(leading: 0.62em, text(size: 8pt, fill: muted, label))
})
#let box-cell(t, hot: false) = block(width: 100%, height: 23pt, inset: (x: 5pt, y: 4pt), radius: 4pt,
  stroke: 0.5pt + (if hot { blue } else { hair }), fill: if hot { bluebg } else { white }, align(horizon, text(size: 8pt, t)))
#let node(title, body) = block(width: 100%, height: 28pt, inset: (x: 5pt, y: 4pt), stroke: 0.6pt + ink, radius: 4pt, {
  text(weight: 600, size: 8.5pt, title)
  if body != [] { linebreak(); text(size: 8pt, fill: muted, body) }
})
#let side(title, body) = block(width: 100%, height: 28pt, inset: (x: 5pt, y: 4pt), stroke: (dash: "dashed", paint: muted, thickness: 0.6pt), radius: 4pt, {
  text(weight: 600, size: 8.5pt, title)
  if body != [] { linebreak(); text(size: 8pt, fill: muted, body) }
})
#let arr = align(center + horizon, polygon(fill: muted, (0pt, 0pt), (5pt, 3pt), (0pt, 6pt)))
// Screenshot at a fixed height; the caption wraps to the picture's width.
#let shot(path, h, cap) = context {
  let pic = image(path, height: h)
  block(breakable: false, width: measure(pic).width, {
    block(clip: true, radius: 6pt, stroke: 0.6pt + hair, pic)
    v(0.1em)
    text(size: 7.8pt, fill: muted, cap)
  })
}
// Metric card: large serif figure, text, then a quiet footnote under a rule.
#let metric(name, big, target, fail) = block(width: 100%, height: 88pt, inset: (x: 7pt, y: 6pt), stroke: 0.5pt + hair, radius: 5pt, {
  text(size: 8pt, fill: muted, weight: 530, name)
  linebreak()
  text(font: serif, size: 20pt, weight: 500, fill: blue, big)
  v(-0.2em)
  text(size: 9pt, target)
  v(1fr)
  line(length: 100%, stroke: 0.4pt + hair)
  v(0.1em)
  text(size: 7.8pt, fill: muted, fail)
})

#block(below: 0.6em)[
  #grid(columns: (auto, 1fr), column-gutter: 5pt, align: horizon,
    mark(15pt), text(font: "Gambarino", size: 14pt, tracking: -0.2pt)[Keyset])
  #v(-0.15em)
  #line(length: 100%, stroke: 0.6pt + hair)
  #v(0.2em)
  #text(font: serif, size: 22pt, weight: 500)[Requesting API keys at Kestrel]
  #v(0.5em)
  #par(leading: 0.75em)[#text(fill: muted)[Abhinav Borah, Product Intern assignment, Oleria] \
  #text(fill: muted)[Prototype (Keyset): ]#link("https://keyset-snowy.vercel.app")[#text(fill: blue, weight: 530)[keyset-snowy.vercel.app]]#h(1.2em)#text(fill: muted)[Video: ]#link("https://youtu.be/areXDXi88_U")[#text(fill: blue, weight: 530)[youtu.be/areXDXi88_U]]]
]

#section("1", "Users", [Tool admins decide; everyone else needs speed or a record.])
#show table.cell.where(y: 0): set text(fill: ink, weight: 420)
#table(
  columns: (1.95fr, 3.25fr, 4.8fr),
  fill: none,
  table.header([Who], [Needs], [Part in the process]),
  [*Requesters*], [A key fast, and a clear next step.], [Ask, then own the key.],
  [*Tool admins* (1 or 2)], [To see in plain words what a key does.], [Decide Tier 2; first step of Tier 3. Backup: security on duty.],
  [*Security* (3 people)], [To know each key's owner and reach.], [Step two of Tier 3, kept small. Review emergencies.],
  [*Managers*], [Their reports' keys, and to take one over on a leaver.], [FYI and fallback owner; do not decide: cannot judge scopes. Daniel Okafor, an Engineering Manager, decides as GitHub tool admin.],
  [*IT*], [Fewer access tickets.], [Run the Slack bot and the HR leaver feed.],
)

#show table.cell.where(y: 0): set text(fill: muted, weight: 530)
#section("2", "Problem", [Nobody can say who owns a key, why it exists or what it reaches.])
Approval is the cheap moment to capture that answer.
#v(0.2em)
#grid(columns: (1fr,) * 6, column-gutter: 4pt,
  fig("19 of 32", [no owner or purpose. About 356 of roughly 600]),
  fig("10 of 32", [made by leavers]),
  fig("6 of 32", [unused 180 days]),
  fig("3 of 32", [depended on, no owner. One runs Stripe payments]),
  fig("3 days", [to trace the leak]),
  fig("5 days", [old IT process. Personal key: 2 minutes]),
)
#v(-0.15em)
#text(size: 7.5pt, fill: muted)[First four: a mock sample of 32 keys I made up; 356 scales it to about 600, an estimate. Last two: from the assignment.]
#v(0.4em)
#let ba(lbl, hot, cells) = (align(horizon, text(size: 8pt, weight: 560, fill: if hot { blue } else { muted }, lbl)),) + cells.map(c => box-cell(c, hot: hot))
#block(breakable: false, grid(columns: (52pt, 1fr, 1fr, 1fr, 1fr), column-gutter: 5pt, row-gutter: 4pt,
  ..ba("Today", false, ([Ticket to IT, about 5 days], [Or a personal key in 2 minutes], [No owner, purpose or end date], [Leak traced in 3 days])),
  ..ba("With Keyset", true, ([/newkey in Slack, decider named], [Tier 1 key in 5 minutes], [Owner, purpose, expiry on every key], [Any key's owner found in 15 minutes])),
))
#v(0.2em)

#section("3", "Solution", [Rules set the tier; a named person decides within a time limit.])
#grid(columns: (1fr, 8pt, 1fr, 8pt, 1fr, 8pt, 1fr, 8pt, 1fr, 8pt, 1fr), row-gutter: 7pt,
  node("Request", [/newkey in Slack]), arr,
  node("Tier", [Set by rules]), arr,
  node("Decide", [Named, timed]), arr,
  node("Key issued", [Expiry, request id]), arr,
  node("Remind", [14 and 1 days]), arr,
  node("Renew or off", [One click]),
  side("Emergency", [At once, 4 hours]), [], [], [], [], [], [], [], side("Existing keys", [Keep, off, not mine]), [], side("Leaver", [Fallback, 7 days]),
)
#v(0.4em)
#align(center, grid(columns: (auto, auto), column-gutter: 14pt, align: top + left,
  shot("shots/form_next.png", 140pt, [Requester sees tier and deciders first.]),
  shot("shots/decide_cards.png", 140pt, [Decider: a narrower grant is suggested next to the GitHub org admin asked for.]),
))
#v(0.3em)
#v(0.2em)
- *Form:* a matching key's owner extends it. Owner says no or misses the Tier 2 limit: tool admin gets a new key. Secret never shared.
- *Decide:* nobody decides their own request. Past the limit: second admin, then security on duty. Limit is per decider.
- *Outcome:* Slack DM tracks status. Declines give reason and next step. Keys belong to apps, not people.
- *Renew:* unused 90 days needs a reason. A key used in the last 7 days is never stopped silently.
- *Existing keys:* unclaimed at 30 days: paused 14, then off, unless used or relied on. Leaver: fallback owner, 7 days.
- *Load:* 40 requests a month: 8 auto, 32 to tool admins, 15 also to security (about 5 each). 10 in a row approved as asked pre-approves a Tier 2 type.
- *Designed, not built:* HR and Slack links, pre-approved list, bypass count, leaving approvers, working hours.

#table(
  columns: (1.75fr, 3.6fr, 2.5fr, 2fr, 1.2fr),
  table.header([Tier], [Rule], [Decider], [Limit], [Key life]),
  [#chip("1")], [Read-only, not sensitive, not org-wide], [Auto], [5 minutes], [90 days],
  [#chip("2")], [Other write, or sensitive read], [Tool admin], [4 working hours], [90 days],
  [#chip("3")], [Admin, key-creating, org-wide, or sensitive write], [Tool admin, then security], [1 working day], [30 days],
  [#chip("Emergency")], [Open incident, link given. Admin: on-call admin in 15 minutes], [Self-serve. Reviewed next day], [Instant], [4 hours],
)
#v(0.3em)
#block(breakable: false)[#table(
  columns: (3.3fr, 3.5fr, 6fr),
  table.header([Request], [Decider], [Outcome]),
  [R-001 Salesforce, read-only], [None], [Under 5 minutes. Shown unused key K-007, same job.],
  [R-002 GitHub org admin], [Daniel Okafor (tool admin), Aisha Khan (security)], [Approved narrower: admin on the 6 repos and repo creation, 14 days, no org admin.],
  [R-003 Slack alerts to \#deploys], [Arjun Mehta, key owner], [Reused bot key K-002. Duplicate K-004 is in use: never paused; tool admin told at 30 days.],
  [R-004 Stripe down (incident INC-2291)], [None. Marcus Reid (security) reviews], [At once, 4 hours. Shown the ownerless Stripe key K-027, not reused.],
)]
#text(size: 7.5pt, fill: muted)[R-001 to R-004: the four sample requests. K-: keys in the mock sample.]

#section("4", "Priorities", [First stop new keys without owners, then clean up the old ones.])
+ *Request flow* with owner, purpose, scope, expiry. Stops about 40 keys a month.
+ *Emergency path.* A slow one drives bypass.
+ *Claim campaign:* likely owners keep or turn off the roughly 600 old keys. Leak came from one.
+ *Expiry with renewal.* Keys end.
+ *Leaver handover.* Ownership follows people.

*Left out:* tool-wide scanning (monthly audit-log check), personal token rules (v2), bulk approve, AI risk scoring.

#section("5", "Success", [Three numbers; the bypass rate warns first.])
#grid(columns: (1fr,) * 3, column-gutter: 6pt,
  metric("Owner drill time", [15 min], [5 random keys monthly. Today 3 days (n = 1).], [Fails when a key takes longer than 15 minutes.]),
  metric("Time to decision", [4 h], [Tier 1: 5 minutes. Tier 2: 8 in 10 in 4 hours, 9 in 10 in 1 day. Tier 3: half in 1 day, 9 in 10 in 2.], [Fails when a request is open past its limit.]),
  metric("Bypass rate", [under 5%], [Bot tokens with no approved request.], [Failure threshold, the warning: above 10% in a month, or rising two months running.]),
)
#v(0.3em)
*Guardrails:* 98% of expired unused keys stopped on time. 100% approvals over 20 decisions, or median under 10 seconds: re-check. Emergency grants under 5%, max 2 a month each.

#section("6", "Assumptions and open questions", [The numbers come from a mock sample.])
- The 32-key sample is mock (see 2); about 600 is an estimate.
- Personal tokens may miss audit logs, so bypass may undercount. Quarterly scan checks.
- Tool admins own per-tool catalogs, with a second admin each. Incident links can be checked.
- Open: will engineers accept tool admins as deciders? Will targets hold after a quarter?
