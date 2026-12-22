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
  box(fill: c.bg, radius: 99pt, inset: (x: 5pt, y: 1.8pt), baseline: 1.6pt, {
    box(width: 4.6pt, height: 4.6pt, radius: 50%, fill: c.fg, baseline: 0.3pt)
    h(3.4pt)
    text(fill: c.fg, weight: 530, t)
  })
}
#set page(paper: "a4", margin: (x: 1.9cm, top: 1.5cm, bottom: 1.3cm))
#set text(size: 9.5pt, font: sans, weight: 420, lang: "en", fill: ink, features: ("tnum",))
#set par(justify: false, leading: 0.52em, spacing: 0.55em)
#set heading(numbering: "1")
#show strong: set text(weight: 560)
#show heading.where(level: 1): it => block(above: 0.85em, below: 0.4em, sticky: true, {
  text(font: serif, size: 14pt, weight: 500, fill: blue, counter(heading).display("1"))
  h(0.55em)
  text(font: serif, size: 14pt, weight: 500, fill: ink, it.body)
})
#show raw: set text(font: "Fragment Mono", size: 7.8pt)
#show regex("\d+ of 32|\b\d+(\.\d+)?%|[RK]-\d{3}"): set text(weight: 560)
#set list(spacing: 0.4em, marker: text(fill: muted)[•])
#set enum(spacing: 0.4em)
#set table(inset: (x: 4pt, y: 3.2pt), stroke: (x, y) => (bottom: if y == 0 { 0.7pt + ink } else { 0.4pt + hair }), align: top + left)
#show table: set text(size: 8pt)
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

= Users

- *Requesters* (engineers, analysts) need a key fast, and a clear answer on what happens next. If it takes days, they go around the process.
- *Tool admins* (1 or 2 per tool; with one, the security person on duty is the backup) need to see in plain words what a key can do, so they can decide Tier 2 and the first step of Tier 3.
- *Security* (3 people) need to know which keys exist, who owns them and what they reach. They cannot review every request.
- *Managers* need to know their reports' keys and to take one over when someone leaves. They get an FYI and are the default fallback owner, but do not decide: they cannot judge what a scope reaches. Daniel Okafor, an Engineering Manager, decides as the GitHub tool admin.
- *IT* needs fewer access tickets. They run the Slack bot and the HR leaver feed.

= Problem

The real problem is not a missing approval step. Nobody can say, for a given key, who owns it, why it exists or what it can reach. The leaked key took 3 days to trace for that reason. In a mock sample of 32 keys, 19 of 32 have no owner or no purpose (about 356 of the roughly 600 found, an estimate). 10 of 32 were made by someone who left. 6 of 32 were unused for over 180 days. 3 of 32 have something depending on them and no owner, so nobody can safely turn them off. One is K-027, which keeps Stripe payments working; its creator left and nobody owns it. The old IT process took 5 days and a personal key takes 2 minutes, so a slow rule gets bypassed. Approval is the cheap moment to capture the answer.

= Solution

*Request.* In Slack (the Chat page in the prototype), the requester types /newkey. The form asks for the tool, plain actions (not scopes), what it reaches (channel, repo or object), a one-sentence purpose, a duration, an owner (prefilled: the requester) and a fallback owner (prefilled: the manager). A "production is down" toggle asks for an incident link. A duplicate check shows any matching key with its owner and last use. Reuse means the owner extends the existing integration. If the owner says no or does not act within the Tier 2 time limit, the request goes to the tool admin as a new-key request with the duplicate flag. The secret is never shared. "I need a new key" needs a reason.

*Decide.* The requester never picks the tier. A per-tool catalog maps actions to scopes and targets to sensitivity, and the highest factor wins. Tool admins decide because they create keys today with no review. Making them the gate closes that path, and they know what a scope reaches. Managers cannot judge that. Nobody decides their own request. A slow decider does not block a request: after the time limit it goes to the second admin, and after one more limit to the security person on duty. The limit is per person, so in Tier 3 the security step starts a new one. Before submit, the form shows the tier, the decider by name and the limit. A Slack DM tracks status. A decline gives the reason and the next step. Approved keys are app or machine-account keys, never personal, so they outlive the requester.

#table(
  columns: (2fr, 3fr, 2.2fr, 1.7fr, 1.6fr),
  table.header([*Tier*], [*Rule*], [*Decider*], [*Time limit*], [*Default duration*]),
  [#chip("1")], [Read-only, no sensitive data, not org-wide], [Auto-approve, logged], [under 5 minutes], [90 days],
  [#chip("2")], [Other write, or read of sensitive data], [Tool admin], [4 working hours], [90 days],
  [#chip("3")], [Admin or key-creating scope, org-wide, or write to sensitive data], [Tool admin, then one security person], [1 working day], [30 days],
  [#chip("Emergency")], [Open incident, link given; write at most, no admin. Admin scope needs the on-call tool admin's approval within 15 minutes], [Self-serve, security reviews next working day], [instant], [4 hours],
)

At 40 requests a month (using the Table A tier mix as an assumption), 8 are auto-approved in minutes, 32 go to tool admins and 15 of those also go to security, which is about 5 a month for each of the 3 security people. Security keeps a pre-approved list: a Tier 2 request type approved as asked 10 times in a row can move to auto-approve. Tier 3 stays small because security is 3 people.

Designed, not built: the HR and Slack connections, the pre-approved list, the bypass count, approvers who leave. The prototype counts working hours as clock hours.

*Working to turned off.* Every new key has an expiry and a request id in its name. Reminders go to the owner and fallback owner 14 days and 1 day before. Renewal is one click and shows last use. A key unused for 90 days needs a reason to renew. A key used in the last 7 days is never stopped silently: with no answer it gets a 7-day grace and goes to the tool admin. When someone leaves, the HR list of leavers moves the key to the fallback owner, who keeps or turns it off within 7 days.

*Existing keys.* Each goes to a likely owner (the creator if still here, else the tool admin), who picks keep (add purpose and expiry), turn off, or not mine (then the tool admin). Unclaimed after 30 days: paused for 14 days, then turned off. A key used in the last 7 days, or with a known dependency, is never paused without a named owner; it goes to the tool admin and security.

#table(
  columns: (2.3fr, 2.1fr, 1.7fr, 2.4fr, 4fr, 1.6fr),
  table.header([*Request*], [*Tier*], [*Path*], [*Decider*], [*Outcome*], [*Time*]),
  [R-001 read-only Salesforce dashboard], [#chip("1")], [Auto-approve], [None], [Approved and logged. Shown own unused key K-007 to claim or turn off.], [under 5 minutes],
  [R-002 GitHub `admin:org` to move 6 repos], [#chip("3")], [Tool admin, then security], [Daniel Okafor, then Aisha Khan], [Approved narrower: admin on the 6 repos and repo creation in the main org, 14 days, no org admin.], [Limit: 1 working day per decider],
  [R-003 Slack deploy alerts to \#deploys], [#chip("2")], [Duplicate match, reuse], [Key owner Arjun Mehta], [Owner adds the service to bot K-002. No new key. K-004, a duplicate of K-002, is in use, so never paused; at 30 days it goes to the tool admin, who owns it until an owner is named.], [No key to issue],
  [R-004 Stripe webhook down, INC-2291], [#chip("Emergency")], [Self-serve], [None. Marcus Reid reviews next working day.], [Granted at once, write only as asked (`webhook_endpoints:write`), 4 hours, no renewal. Duplicate check shows K-027, the ownerless payments webhook key; it is not reused. Next-day review assigns K-027 an owner.], [instant],
)

= Priorities

Build first, in order:
+ Request flow with tiers, owner, purpose, scope and expiry captured. It stops the problem growing at about 40 keys a month.
+ Emergency path. A slow urgent path is the main reason to go around the process.
+ Legacy claim campaign for the roughly 600 existing keys. The leak came from an existing key, and 19 of 32 sample keys have no owner or purpose. It needs the record from step 1.
+ Expiry with owner-confirmed renewal, so keys do not live forever.
+ Leaver handover, so ownership follows people out.

Left out for now: automatic scanning of every tool (a monthly audit-log check is enough to start); personal token rules (settings differ per tool; the bypass rate and a quarterly scan show if they are needed, v2); bulk approve (risk of rubber-stamping); AI risk scoring (tier rules are enough at 40 requests a month).

= Success

+ *Owner drill time.* Each month security picks 5 live keys at random and times how long it takes to name the owner, purpose and reach. Target under 15 minutes per key. Today: 3 days (one case, n = 1). The drill samples existing keys too, so it also tracks the claim campaign.
+ *Time to decision*, by tier. Tier 1 under 5 minutes. Tier 2: 8 in 10 decided inside the 4-hour limit and 9 in 10 within 1 working day. Tier 3 (two deciders): half within 1 working day, 9 in 10 within 2. A request still open past its time is a miss.
+ *Bypass rate*, the failure warning: monthly share of integration and bot tokens created with no approved request. Target under 5% by the end of the first quarter. Failure threshold: above 10% in any month, or rising two months in a row. A rising bypass rate means the process is too slow or too hard, whatever the other numbers say.

Guardrails: expired unused keys stopped on time, 98% or more; rubber-stamp signal, 100% approvals over 20 or more decisions or a median under 10 seconds triggers a re-check of a sample; emergency share under 5% of grants and no one using it more than twice a month, each reviewed the next working day.

= Assumptions and open questions

- The 32-key sample is mock. Scaling to about 600 is an estimate, not a measurement.
- Personal tokens may not show in org audit logs, so the bypass rate may undercount. A quarterly manual scan checks it.
- Tool admins own a per-tool catalog, and every tool gets a second admin at rollout.
- An incident tool exists and its links can be checked.
- Open: will engineers accept tool admins as deciders? Will my targets hold after a quarter of data?

#v(0.2em)
AI use: I used Claude for research, mock data, drafting and the prototype code; the decisions are mine.
