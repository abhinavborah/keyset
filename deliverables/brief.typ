#set page(paper: "a4", margin: (x: 2cm, y: 1.7cm))
#set text(size: 10pt, font: ("Helvetica Neue", "Arial"), lang: "en")
#set par(justify: false, leading: 0.55em, spacing: 0.6em)
#set heading(numbering: "1")
#show heading.where(level: 1): set text(size: 11.5pt)
#show heading.where(level: 1): set block(above: 0.9em, below: 0.5em)
#set list(spacing: 0.45em)
#set enum(spacing: 0.45em)
#set table(stroke: 0.4pt + luma(150), inset: 3.5pt)
#show table: set text(size: 8.5pt)

#text(size: 16pt, weight: "bold")[Requesting API keys at Kestrel] \
Abhinav Borah, Product Intern assignment, Oleria, 23 December 2026 \
Prototype (Keyset): [link]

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
  columns: (1.3fr, 3fr, 2.2fr, 1.7fr, 1.6fr),
  [*Tier*], [*Rule*], [*Decider*], [*Time limit*], [*Default duration*],
  [1], [Read-only, no sensitive data, not org-wide], [Auto-approve, logged], [under 5 minutes], [90 days],
  [2], [Other write, or read of sensitive data], [Tool admin], [4 working hours], [90 days],
  [3], [Admin or key-creating scope, org-wide, or write to sensitive data], [Tool admin, then one security person], [1 working day], [30 days],
  [Emergency], [Open incident, link given; write at most, no admin. Admin scope needs the on-call tool admin's approval within 15 minutes], [Self-serve, security reviews next working day], [instant], [4 hours],
)

At 40 requests a month (using the Table A tier mix as an assumption), 8 are auto-approved in minutes, 32 go to tool admins and 15 of those also go to security, which is about 5 a month for each of the 3 security people. Security keeps a pre-approved list: a Tier 2 request type approved as asked 10 times in a row can move to auto-approve. Tier 3 stays small because security is 3 people.

Designed, not built: the HR and Slack connections, the pre-approved list, the bypass count, approvers who leave. The prototype counts working hours as clock hours.

*Working to turned off.* Every new key has an expiry and a request id in its name. Reminders go to the owner and fallback owner 14 days and 1 day before. Renewal is one click and shows last use. A key unused for 90 days needs a reason to renew. A key used in the last 7 days is never stopped silently: with no answer it gets a 7-day grace and goes to the tool admin. When someone leaves, the HR list of leavers moves the key to the fallback owner, who keeps or turns it off within 7 days.

*Existing keys.* Each goes to a likely owner (the creator if still here, else the tool admin), who picks keep (add purpose and expiry), turn off, or not mine (then the tool admin). Unclaimed after 30 days: paused for 14 days, then turned off. A key used in the last 7 days, or with a known dependency, is never paused without a named owner; it goes to the tool admin and security.

#table(
  columns: (2.3fr, 1.6fr, 1.7fr, 2.4fr, 4fr, 1.6fr),
  table.header([*Request*], [*Tier*], [*Path*], [*Decider*], [*Outcome*], [*Time*]),
  [R-001 read-only Salesforce dashboard], [1], [Auto-approve], [None], [Approved and logged. Shown own unused key K-007 to claim or turn off.], [under 5 minutes],
  [R-002 GitHub `admin:org` to move 6 repos], [3], [Tool admin, then security], [Daniel Okafor, then Aisha Khan], [Approved narrower: admin on the 6 repos and repo creation in the main org, 14 days, no org admin.], [Limit: 1 working day per decider],
  [R-003 Slack deploy alerts to \#deploys], [2], [Duplicate match, reuse], [Key owner Arjun Mehta], [Owner adds the service to bot K-002. No new key. K-004, a duplicate of K-002, is in use, so never paused; at 30 days it goes to the tool admin, who owns it until an owner is named.], [No key to issue],
  [R-004 Stripe webhook down, INC-2291], [Emergency], [Self-serve], [None. Marcus Reid reviews next working day.], [Granted at once, write only as asked (`webhook_endpoints:write`), 4 hours, no renewal. Duplicate check shows K-027, the ownerless payments webhook key; it is not reused. Next-day review assigns K-027 an owner.], [instant],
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
