#set page(paper: "a4", margin: 2cm)
#set text(size: 10pt, font: ("Helvetica Neue", "Arial"), lang: "en")
#set par(justify: false, leading: 0.55em, spacing: 0.7em)
#set heading(numbering: "1")
#show heading.where(level: 1): set text(size: 11.5pt)
#show heading.where(level: 1): set block(above: 0.9em, below: 0.5em)
#set list(spacing: 0.45em)
#set enum(spacing: 0.45em)
#set table(stroke: 0.4pt + luma(150), inset: 3.5pt)
#show table: set text(size: 8.5pt)

#text(size: 16pt, weight: "bold")[Requesting API keys at Kestrel] \
Abhinav Borah, Product Intern assignment, Oleria, 23 December 2026 \
Prototype: [link]

= Users

- *Requesters* (engineers, analysts) need a key fast, and a clear answer on what happens next. If it takes days, they go around the process.
- *Tool admins* (1 or 2 per tool) need to see in plain words what a key can do, so they can decide Tier 2 and the first step of Tier 3.
- *Security* (3 people) need to know which keys exist, who owns them and what they reach. They cannot review every request.
- *Managers* get an FYI and are the default fallback owner. *IT* runs the tooling and the leaver feed from HR. Neither decides.

= Problem

The real problem is not a missing approval step. Nobody can say, for a given key, who owns it, why it exists or what it can reach. The leaked key took 3 days to trace for that reason. In a mock sample of 32 keys, 19 of 32 have no owner or no purpose (about 356 of the roughly 600 found, an estimate). 10 of 32 were made by someone who left. 6 of 32 were unused for over 180 days. 3 of 32 have something depending on them and no owner, so nobody can safely turn them off. The old IT process took 5 days and a personal key takes 2 minutes, so a slow rule gets bypassed. Approval is the cheap moment to capture the answer.

= Solution

*Request.* In Slack, the requester types /newkey. The form asks for the tool, plain actions (not scopes), a target, a one-sentence purpose, a duration, an owner (prefilled: the requester) and a fallback owner (prefilled: the manager). A "production is down" toggle asks for an incident link. A duplicate check shows any matching key with its owner and last use. Reuse means the owner extends the existing integration. The secret is never shared. "I need a new key" needs a reason.

*Decide.* The requester never picks the tier. A per-tool catalog maps actions to scopes and targets to sensitivity, and the highest factor wins. A slow decider is never a wait: after the target time the request goes to the second admin, and at twice the target to the security person on duty.

#table(
  columns: (0.9fr, 3fr, 2.2fr, 1.7fr, 1.6fr),
  [*Tier*], [*Rule*], [*Decider*], [*Target time*], [*Default length*],
  [1], [Read-only, no sensitive data, not org-wide], [Auto-approve, logged], [under 5 minutes], [90 days],
  [2], [Other write, or read of sensitive data], [Tool admin], [median under 4 working hours], [90 days],
  [3], [Admin or key-creating scope, org-wide, or write to sensitive data], [Tool admin, then one security person], [median under 1 working day], [30 days],
  [Emergency], [Open incident, link given], [Self-serve, security reviews next working day], [instant], [4 hours],
)

At 40 requests a month (using the Table A tier mix as an assumption), 8 are auto-approved in minutes, 32 go to tool admins and 15 of those also go to security, which is 5 each across 3 people. Tier 2 and 3 have the targets above, emergency is instant, and the old IT process took 5 days. Security keeps a pre-approved list: a Tier 2 request type approved as asked 10 times in a row can move to auto-approve.

*Working to turned off.* Every key has an expiry and a request id in its name. Reminders go to the owner and fallback owner 14 days and 1 day before. Renewal is one click and shows last use. A key unused for 90 days needs a reason to renew. A key used in the last 7 days is never stopped silently: with no answer it gets a 7-day grace and goes to the tool admin. When someone leaves, HR's leaver event moves the key to the fallback owner, who keeps or turns it off within 7 days.

#table(
  columns: (2.6fr, 0.9fr, 1.9fr, 2.6fr, 4fr, 1.6fr),
  [*Request*], [*Tier*], [*Path*], [*Decider*], [*Outcome*], [*Time*],
  [R-001 read-only Salesforce dashboard], [1], [Auto-approve], [None], [Approved and logged. Shown own unused key K-007 to claim or turn off.], [under 5 minutes],
  [R-002 GitHub `admin:org` to move 6 repos], [3], [Tool admin, then security], [Daniel Okafor, then Aisha Khan], [Approved narrower: admin on the 6 repos only, 14 days, no org admin.], [Tier 3 target: median under 1 working day],
  [R-003 Slack deploy alerts to \#deploys], [2], [Duplicate match, reuse], [Key owner Arjun Mehta], [Owner adds the service to bot K-002. No new key. K-004 duplicates K-002.], [No key to issue],
  [R-004 Stripe webhook down, INC-2291], [Emergency], [Self-serve], [None. Marcus Reid reviews next working day.], [Granted at once, write capped to `webhook_endpoints:write`, 4 hours, no renewal. Admin and security notified.], [instant],
)

= Priorities

Build first, in order:
+ Request flow with tiers, owner, purpose, scope and expiry captured. It stops the problem growing at about 40 keys a month.
+ Emergency path. A slow urgent path is the main reason to go around the process.
+ Legacy claim campaign for the roughly 600 existing keys, in v1 by decision. It needs the record from step 1.
+ Expiry with owner-confirmed renewal, so keys do not live forever.
+ Leaver handover, so ownership follows people out.

Left out for now: automatic scanning of every tool (a monthly audit-log check is enough to start); personal token policy changes (per-tool, v2); bulk approve (risk of rubber-stamping); AI risk scoring (tier rules are enough at 40 requests a month).

= Success

+ *Owner drill time.* Each month security picks 5 live keys at random and times how long it takes to name the owner, purpose and reach. Target under 15 minutes per key. Today: 3 days (one case, n = 1).
+ *Time to grant*, median and p90 by tier. Tier 1 under 5 minutes. Tier 2 median under 4 working hours, p90 under 1 working day. Tier 3 median under 1 working day, p90 under 2 working days.
+ *Bypass rate*, the failure warning: monthly share of integration and bot tokens created with no approved request. Target under 5% by the end of the first quarter. Failure threshold: above 10% in any month, or rising two months in a row. A rising bypass rate means the process is too slow or too hard, even if every other number looks good.

Guardrails: expired unused keys stopped on time, 98% or more; rubber-stamp signal, 100% approvals over 20 or more decisions or a median under 10 seconds; emergency share under 5% of grants, each reviewed the next working day.

= Assumptions and open questions

- The 32-key sample is mock. Scaling to about 600 is an estimate, not a measurement.
- Personal tokens may not show in org audit logs, so the bypass rate may undercount. Check per tool.
- Tool admins own a per-tool catalog, and every tool has a second admin.
- An incident tool exists and its links can be checked.
- Open: will engineers accept tool admins as deciders? Do the targets hold after 30 days of data?

#v(0.6em)
AI use: I used Claude for research, mock data, drafting and the prototype code; the decisions are mine.
