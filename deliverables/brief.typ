#set document(title: "Requesting API keys at Kestrel")

#let ink = rgb("#14161b")
#let muted = rgb("#5a5f6b")
#let hair = rgb("#e4e6eb")
#let blue = rgb("#3257e0")
#let tiers = (
  "1": (fg: rgb("#17693f"), bg: rgb("#e6f5ec")),
  "2": (fg: rgb("#8a5300"), bg: rgb("#fdf1d8")),
  "3": (fg: rgb("#b3261e"), bg: rgb("#fdeae8")),
  "Emergency": (fg: rgb("#14161b"), bg: rgb("#e4e6eb")),
)
#let mark-svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path fill='#14161b' fill-rule='evenodd' d='M12.0 0.7L12.4 0.7L12.8 0.8L13.2 1.0L13.6 1.2L14.0 1.4L14.3 1.7L14.8 1.6L15.2 1.6L15.7 1.5L16.1 1.6L16.5 1.7L16.9 1.8L17.3 2.0L17.6 2.3L17.9 2.6L18.2 3.0L18.4 3.4L18.6 3.8L19.0 3.9L19.4 4.0L19.8 4.2L20.2 4.4L20.5 4.6L20.8 5.0L21.1 5.3L21.3 5.7L21.4 6.1L21.5 6.5L21.5 7.0L21.5 7.4L21.8 7.7L22.2 8.0L22.5 8.3L22.7 8.7L22.9 9.1L23.0 9.5L23.1 9.9L23.1 10.3L23.0 10.8L22.9 11.2L22.7 11.6L22.6 12.0L22.7 12.4L22.9 12.8L23.0 13.2L23.1 13.7L23.1 14.1L23.0 14.5L22.9 14.9L22.7 15.3L22.5 15.7L22.2 16.0L21.8 16.3L21.5 16.6L21.5 17.0L21.5 17.5L21.4 17.9L21.3 18.3L21.1 18.7L20.8 19.0L20.5 19.4L20.2 19.6L19.8 19.8L19.4 20.0L19.0 20.1L18.6 20.2L18.4 20.6L18.2 21.0L17.9 21.4L17.6 21.7L17.3 22.0L16.9 22.2L16.5 22.3L16.1 22.4L15.7 22.5L15.2 22.4L14.8 22.4L14.3 22.3L14.0 22.6L13.6 22.8L13.2 23.0L12.8 23.2L12.4 23.3L12.0 23.3L11.6 23.3L11.2 23.2L10.8 23.0L10.4 22.8L10.0 22.6L9.7 22.3L9.2 22.4L8.8 22.4L8.3 22.5L7.9 22.4L7.5 22.3L7.1 22.2L6.7 22.0L6.4 21.7L6.1 21.4L5.8 21.0L5.6 20.6L5.4 20.2L5.0 20.1L4.6 20.0L4.2 19.8L3.8 19.6L3.5 19.4L3.2 19.0L2.9 18.7L2.7 18.3L2.6 17.9L2.5 17.5L2.5 17.0L2.5 16.6L2.2 16.3L1.8 16.0L1.5 15.7L1.3 15.3L1.1 14.9L1.0 14.5L0.9 14.1L0.9 13.7L1.0 13.2L1.1 12.8L1.3 12.4L1.4 12.0L1.3 11.6L1.1 11.2L1.0 10.8L0.9 10.3L0.9 9.9L1.0 9.5L1.1 9.1L1.3 8.7L1.5 8.3L1.8 8.0L2.2 7.7L2.5 7.4L2.5 7.0L2.5 6.5L2.6 6.1L2.7 5.7L2.9 5.3L3.2 5.0L3.5 4.6L3.8 4.4L4.2 4.2L4.6 4.0L5.0 3.9L5.4 3.8L5.6 3.4L5.8 3.0L6.1 2.6L6.4 2.3L6.7 2.0L7.1 1.8L7.5 1.7L7.9 1.6L8.3 1.5L8.8 1.6L9.2 1.6L9.7 1.7L10.0 1.4L10.4 1.2L10.8 1.0L11.2 0.8L11.6 0.7ZM12 5.7a3.9 3.9 0 0 1 1.95 7.28l1.75 5.3h-7.4l1.75-5.3A3.9 3.9 0 0 1 12 5.7Z'/></svg>"
#let mark(h) = image(bytes(mark-svg), height: h)
#let sans = "Switzer"
#let serif = "Newsreader 16pt"
#let tight(body) = text(features: ("tnum",), body)

// Option 1, Panel: the app's panel look. Serif titles, hairline rules, pill chips with a dot.
#let chip(t) = {
  let c = tiers.at(t)
  box(fill: c.bg, radius: 99pt, clip: false, inset: (x: 5pt, y: 1.8pt), baseline: 1.6pt, {
    box(width: 4.6pt, height: 4.6pt, radius: 50%, fill: c.fg, baseline: 0.3pt)
    h(3.4pt)
    text(fill: c.fg, weight: 530, box(t))
  })
}
#set page(paper: "a4", margin: (x: 1.9cm, top: 1.5cm, bottom: 1.3cm))
#set text(size: 9.5pt, font: sans, weight: 420, lang: "en", fill: ink, features: ("tnum",))
#set par(justify: false, leading: 0.54em, spacing: 0.6em)
#set heading(numbering: "1")
#show strong: set text(weight: 560)
#show heading.where(level: 1): it => block(above: 0.85em, below: 0.4em, sticky: true, {
  text(font: serif, size: 14pt, weight: 500, fill: blue, counter(heading).display("1"))
  h(0.55em)
  text(font: serif, size: 14pt, weight: 500, fill: ink, it.body)
})
#show raw: set text(font: "Fragment Mono", size: 7.8pt)
#show regex("\d+ of 32|\b\d+(\.\d+)?%|[RK]-\d{3}"): set text(weight: 560)
#set list(spacing: 0.45em, marker: text(fill: muted)[•])
#set enum(spacing: 0.4em)
#set table(inset: (x: 4pt, y: 3.6pt), stroke: (x, y) => (bottom: if y == 0 { 0.7pt + ink } else { 0.4pt + hair }), align: top + left)
#show table: set text(size: 8.2pt)
#show table.cell.where(y: 0): set text(fill: muted, weight: 530)
#block(below: 0.9em)[
  #grid(columns: (auto, 1fr), column-gutter: 5pt, align: horizon,
    mark(15pt), text(font: "Gambarino", size: 14pt, tracking: -0.2pt)[Keyset])
  #v(-0.15em)
  #line(length: 100%, stroke: 0.6pt + hair)
  #v(0.2em)
  #text(font: serif, size: 22pt, weight: 500)[Requesting API keys at Kestrel] \
  #text(fill: muted)[Abhinav Borah, Product Intern assignment, Oleria, 23 December 2026] \
  #text(fill: muted)[Prototype (Keyset): ]#text(fill: blue, weight: 530)[[link]]
]


#let fig(n, label) = block(width: 100%, inset: (x: 6pt, y: 5pt), stroke: 0.5pt + hair, radius: 3pt, {
  text(font: serif, size: 17pt, weight: 500, fill: blue, n)
  linebreak()
  text(size: 8pt, fill: muted, label)
})
#let node(title, body) = block(width: 100%, inset: (x: 5pt, y: 4pt), stroke: 0.6pt + ink, radius: 3pt, {
  text(weight: 600, size: 8.5pt, title)
  linebreak()
  text(size: 8pt, fill: muted, body)
})
#let side(title, body) = block(width: 100%, inset: (x: 5pt, y: 4pt), stroke: (dash: "dashed", paint: muted, thickness: 0.6pt), radius: 3pt, {
  text(weight: 600, size: 8.5pt, title)
  linebreak()
  text(size: 8pt, fill: muted, body)
})
#let arr = align(center + horizon, polygon(fill: muted, (0pt, 0pt), (5pt, 3pt), (0pt, 6pt)))
#let metric(name, target, fail) = block(width: 100%, height: 92pt, inset: (x: 6pt, y: 5pt), stroke: 0.5pt + hair, radius: 3pt, {
  text(font: serif, size: 11pt, weight: 500, name)
  linebreak()
  text(size: 8.5pt)[*Target:* #target]
  linebreak()
  text(size: 8.5pt)[#fail]
})

= Users

#table(
  columns: (1.5fr, 3fr, 3.6fr),
  table.header([*Who*], [*Needs*], [*Part in the process*]),
  [*Requesters*], [A key fast, and a clear next step.], [Ask, then own the key.],
  [*Tool admins* (1 or 2 per tool)], [To see in plain words what a key can do.], [Decide Tier 2 and step one of Tier 3. Backup: security on duty.],
  [*Security* (3 people)], [To know each key's owner and reach.], [Second step of Tier 3. Review emergencies.],
  [*Managers*], [Their reports' keys, and to take one over on a leaver.], [FYI and default fallback owner. Do not decide: cannot judge scopes. Daniel Okafor, an Engineering Manager, decides as GitHub tool admin.],
  [*IT*], [Fewer access tickets.], [Run the Slack bot and the HR leaver feed.],
)

= Problem

Nobody can say, for a key, who owns it, why it exists or what it reaches. Approval is the cheap moment to capture that.

#v(0.2em)
#grid(columns: (1fr,) * 6, column-gutter: 4pt,
  fig("19 of 32", [no owner or purpose. About 356 of the roughly 600 (estimate)]),
  fig("10 of 32", [made by someone who left]),
  fig("6 of 32", [unused over 180 days]),
  fig("3 of 32", [depended on, no owner. K-027 runs Stripe]),
  fig("3 days", [to trace the leaked key]),
  fig("5 days", [old IT process. A personal key takes 2 minutes]),
)

= Solution

#grid(columns: (1fr, 8pt, 1fr, 8pt, 1fr, 8pt, 1fr, 8pt, 1fr, 8pt, 1fr), row-gutter: 5pt,
  node("Request", [/newkey in Slack]), arr,
  node("Tier", [Set by rules, not the requester]), arr,
  node("Decide", [By name, with a limit]), arr,
  node("Key issued", [Expiry, request id]), arr,
  node("Remind", [14 days and 1 day before]), arr,
  node("Renew or off", [One click, shows last use]),
  side("Emergency", [Granted at once, 4 hours]), [], [], [], [], [], [], [], side("Existing keys", [Keep, turn off, not mine]), [], side("Leaver", [Fallback owner has 7 days]),
)

#v(0.3em)
- *Form:* tool, plain actions, target, purpose, duration, owner and fallback (prefilled). "Production is down" asks for an incident link. A matching key shows its owner, who extends it, so no new key is made. If the owner says no or misses the Tier 2 limit, the tool admin gets it as a new key. The secret is never shared.
- *Outcome:* a Slack DM tracks status. A decline gives the reason and the next step. Keys are app or machine-account keys, never personal, so they outlive the requester.
- *Decide:* tool admins create keys today with no review and know what a scope reaches. No one decides their own request. Past the limit it goes to the second admin, then security on duty. The limit is per decider. The form shows tier, decider and limit first.
- *Renew:* unused 90 days needs a reason. A key used in the last 7 days is never stopped silently: 7-day grace, then the tool admin.
- *Existing keys:* unclaimed after 30 days, paused 14, then off. A key used in the last 7 days or with a dependency is never paused ownerless. It goes to the tool admin and security.
- *Load:* of 40 requests a month, 8 auto-approve, 32 go to tool admins, 15 also to security (about 5 each). Tier 3 stays small because security is 3 people. A Tier 2 type approved as asked 10 times in a row can auto-approve.
- *Designed, not built:* HR and Slack connections, pre-approved list, bypass count, approvers who leave. The prototype counts working hours as clock hours.

#table(
  columns: (1.95fr, 3.85fr, 2.5fr, 1.6fr, 1.1fr),
  table.header([*Tier*], [*Rule*], [*Decider*], [*Limit*], [*Key life*]),
  [#chip("1")], [Read-only, no sensitive data, not org-wide], [Auto, logged], [5 minutes], [90 days],
  [#chip("2")], [Other write, or read of sensitive data], [Tool admin], [4 working hours], [90 days],
  [#chip("3")], [Admin or key-creating scope, org-wide, or write to sensitive data], [Tool admin, then security], [1 working day], [30 days],
  [#chip("Emergency")], [Open incident, link given. Write at most; admin needs the on-call tool admin in 15 minutes], [Self-serve. Security reviews next day], [Instant], [4 hours],
)

#block(breakable: false)[#table(
  columns: (2.6fr, 1.9fr, 2.4fr, 6.3fr),
  table.header([*Request*], [*Tier*], [*Decider*], [*Outcome*]),
  [R-001 read-only Salesforce dashboard], [#chip("1")], [None], [Approved in under 5 minutes. Shown own unused key K-007.],
  [R-002 GitHub `admin:org` to move 6 repos], [#chip("3")], [Daniel Okafor, then Aisha Khan], [Approved narrower: admin on the 6 repos and repo creation in the main org, 14 days, no org admin.],
  [R-003 Slack deploy alerts to \#deploys], [#chip("2")], [Arjun Mehta, key owner], [Reuse: added to bot K-002, no new key. K-004, a duplicate, is in use so never paused. The tool admin gets it at 30 days.],
  [R-004 Stripe webhook down, INC-2291], [#chip("Emergency")], [None. Marcus Reid reviews next day.], [Granted at once, `webhook_endpoints:write`, 4 hours. Ownerless K-027 is shown, not reused. The review gives it an owner.],
)]

= Priorities

+ *Request flow* with owner, purpose, scope, expiry. Stops growth of about 40 keys a month.
+ *Emergency path.* A slow one drives bypass.
+ *Claim campaign* for the roughly 600 old keys. The leak came from one.
+ *Expiry with renewal.* Keys do not live forever.
+ *Leaver handover.* Ownership follows people out.

*Left out:* tool-wide scanning (monthly audit-log check instead), personal token rules (v2), bulk approve (rubber-stamping), AI risk scoring (rules suffice).

= Success

#grid(columns: (1fr,) * 3, column-gutter: 5pt,
  metric("Owner drill time", [under 15 minutes per key, timed monthly on 5 random keys. Today 3 days (n = 1).], [*Fails when* a key takes longer.]),
  metric("Time to decision", [Tier 1 under 5 minutes. Tier 2: 8 in 10 within 4 hours, 9 in 10 within 1 day. Tier 3: half within 1 day, 9 in 10 within 2.], [*Fails when* a request is open past its time.]),
  metric("Bypass rate", [under 5% by end of quarter one. Share of bot tokens made with no approved request.], [*Failure threshold:* above 10% in any month, or rising two months running. The process is too slow or too hard.]),
)
#v(0.3em)
*Guardrails:* expired unused keys stopped on time, 98% or more. Rubber-stamp signal (100% approvals over 20 decisions, or a median under 10 seconds) triggers a re-check. Emergency grants under 5%, none over 2 a month per person.

= Assumptions and open questions

- The 32-key sample is mock. Scaling to about 600 is an estimate, not a measurement.
- Personal tokens may miss audit logs, so the bypass rate may undercount. A quarterly scan checks it.
- Tool admins own a per-tool catalog. Every tool gets a second admin at rollout.
- An incident tool exists. Its links can be checked.
- Open: will engineers accept tool admins as deciders? Will my targets hold after a quarter of data?

#v(0.2em)
AI use: I used Claude for research, mock data, drafting and the prototype code; the decisions are mine.
