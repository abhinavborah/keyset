---
type: Research Note
title: "Approval fatigue and decision design"
description: "Why approvals turn into rubber-stamping, and what a one-request approve or decline screen should show to stop it."
tags: [research, approvals, human-factors, access-review]
generated: { by: claude-code/sonnet, at: 2026-12-20T21:52:00Z }
sources:
  - id: alice
    resource: https://research.google/pubs/alice-in-warningland-a-large-scale-field-study-of-browser-security-warning-effectiveness/
    title: "Alice in Warningland: A Large-Scale Field Study of Browser Security Warning Effectiveness (Akhawe and Felt, USENIX Security 2013)"
  - id: polymorphic
    resource: https://scholarsarchive.byu.edu/facpub/9306
    title: "How Polymorphic Warnings Reduce Habituation in the Brain, fMRI study (Anderson et al., CHI 2015)"
  - id: androidperm
    resource: https://www2.eecs.berkeley.edu/Pubs/TechRpts/2012/EECS-2012-26.html
    title: "Android Permissions: User Attention, Comprehension, and Behavior (Felt et al., SOUPS 2012)"
  - id: letagent
    resource: https://www.alphaxiv.org/abs/2610.06047
    title: "Let the Agent Do It? How Software Practitioners Understand and Make Permission Decisions in Agentic AI Assistants (arXiv 2610.06047, 2026-10)"
  - id: caper
    resource: https://www.alphaxiv.org/abs/2610.40753
    title: "Shall We Approve? Consequence-Aware Approval for Autonomous Coding Agents (arXiv 2610.40753, 2026-10)"
  - id: oauthhub
    resource: https://www.alphaxiv.org/abs/2603.10056
    title: "OAuthHub: Mitigating OAuth Data Overaccess through a Local Data Hub (arXiv 2603.10056, 2026-03)"
  - id: serverless
    resource: https://arxiv.org/pdf/2607.02875
    title: "Permissions on the Loose: Measuring Overprivilege in Real-World Serverless Applications (arXiv 2607.02875, 2026)"
  - id: ohauth
    resource: https://www.helpnetsecurity.com/2026/06/04/oauth-marketplace-apps-audit/
    title: "OAuth marketplace apps keep access after publishers vanish (Help Net Security, 2026-06-04)"
  - id: datadog
    resource: https://www.datadoghq.com/state-of-cloud-security-2025/
    title: "State of Cloud Security 2025 (Datadog)"
  - id: shadowsec
    resource: https://discovery-pp.ucl.ac.uk/id/eprint/1462481/1/Kirlappos%252C%20Parkin%252C%20Sasse%20-%20Shadow%20Security-nocop.pdf
    title: "Learning from Shadow Security (Kirlappos, Parkin, Sasse, 2014)"
  - id: shadowit
    resource: https://www.usenix.org/conference/soups2024/presentation/van-acken
    title: "Who is the IT Department Anyway: Shadow IT Mindsets Among Corporate Employees (van Acken et al., SOUPS 2024)"
  - id: hungryjudge
    resource: https://dlab.sauder.ubc.ca/sjdm/journal/16/16823/jdm16823.html
    title: "The irrational hungry judge effect revisited (Glockner, Judgment and Decision Making)"
  - id: okta
    resource: https://support.okta.com/help/s/article/Access-Certification-Helping-Reviewers-Decide-whether-to-Approve-or-Revoke-Access
    title: "Access Certification: Helping Reviewers Decide whether to Approve or Revoke Access (Okta support)"
  - id: darkreading
    resource: https://www.darkreading.com/cybersecurity-operations/access-reviews-are-compliance-theater-what-reduces-risk
    title: "Access Reviews Are Compliance Theater (Dark Reading)"
  - id: startwithidentity
    resource: https://startwithidentity.com/articles/access-review-certification-best-practices/
    title: "Access Review and Certification Best Practices (Start with Identity)"
  - id: zluri
    resource: https://www.zluri.com/eye-on-identity/access-review-methodology-system-owner-vs-manager-identity-review
    title: "Access review methodology: system owner vs manager (Zluri)"
---

# Approval fatigue and decision design

Checked: 2026-12-21

## Summary
- Approvers click yes on most requests. The cause is design: many prompts, little context, and a cheap "yes" with a hidden cost. It is not laziness. [multiple sources]
- Attention to a repeated prompt drops fast. One fMRI study saw a sharp fall after the second exposure. Prompt volume is the main lever. [primary, one lab]
- The best-supported fix is fewer, riskier, better-explained prompts. Show what the request will do, not only what it asks for. [primary, mixed]
- Over-permissioned tokens and apps are the normal case, not the exception. A reviewer who sees only a scope name cannot judge them. [measurement studies]
- Slow or opaque approval pushes people to workarounds (shadow IT). A fast, clear path is a security control. [primary, interviews]
- No study found that measures approver proximity (manager vs resource owner) on decision quality. Treat that as a design guess to test. [gap]

## Findings

Strength tags: primary (peer reviewed or paper), measurement (data set), vendor (marketing or blog, numbers unverified), opinion.

### 1. Warning and prompt fatigue
- A field study of over 25 million browser warning impressions found large differences in click-through by warning design. Chrome users proceeded through about 70 percent of one SSL warning type. Firefox, with a harder bypass, saw 33 percent. Malware and phishing warnings ranged from 9 to 23 percent. Lesson: the same risk gets different outcomes depending on the UI. Users do not always ignore warnings. [primary][alice]
- An fMRI study found visual attention fell sharply after the second exposure to the same warning. A warning that changed its look resisted this better. Same group's later work saw attention drop across a five-day work week, with partial recovery overnight. Small lab samples. I read the abstract and search summaries only, not the full paper. [primary][polymorphic]
- Android install-time permissions: 17 percent of participants paid attention to permissions during install. Only 3 percent of 308 survey respondents answered three comprehension questions correctly. 42 percent of 25 lab participants did not know permissions existed. Old (2012) and a different permission model, but the attention result is still the best-known baseline. [primary][androidperm]
- A 2026 interview and survey study of software practitioners (17 interviews, 107 survey respondents) on agent permission prompts: 20.6 percent of survey respondents said they approve by default. 31.8 percent check the named file, 25.2 percent look at the command or title. Some interviewees click through repeated prompts without looking. The same paper cites a report that users approve 93 percent of Claude Code permission prompts (second hand, not checked at source). [primary, preprint][letagent]
- A 2026 preprint on approval for coding agents says asking a human to approve every command does not scale and leads to approval fatigue. It proposes showing the predicted consequence of a command (what files or state would change) to the approver. Its tests are on agent commands, not on key requests. Reported gains are for automated approvers. I did not verify the numbers. [primary, preprint][caper]

### 2. Rubber-stamping in access reviews
- Practitioner sources agree on the pattern: near 100 percent approval, very fast completion, bulk "approve all" use. One source claims reviewers approve over 95 percent of access and spend under 10 seconds per item, and that a revoke rate under 5 percent suggests rubber-stamping. It names no study. Unverified. [vendor, opinion][startwithidentity]
- Sources frame it as a control design failure: too many items, no context, and a fear that revoking will break someone's work. [opinion][darkreading]
- Common fixes in this literature: show last-used date, show peer comparison, ask for a written reason on high-risk approvals, and review high-risk items more often. None of these is tested in a controlled study that I found. [vendor, opinion][zluri]
- Okta documents a reviewer view with last access date, assignment history, previous review decisions and an optional recommendation marked "for information only". This shows what a mature product puts in front of a reviewer. [vendor doc][okta]

### 3. Decision fatigue
- The "hungry judge" result (parole rulings drop later in a session) is widely cited. Reanalysis and simulation say the effect is overestimated and may come from case ordering and break scheduling. Do not use it as proof that approvers get tired. Use the volume and attention evidence above instead. [primary, contested][hungryjudge]

### 4. Over-permissioned tokens, apps and keys
- A 2026 measurement of 689 serverless apps found wildcard policies had a very high reduction potential (99.02 percent of granted permissions could be removed in apps with wildcards). Authors note correct policies are hard to write. Cloud IAM, not API keys, but the same behavior. [measurement][serverless]
- OAuth over-access: in a study of 218 apps, the authors argue that coarse scopes leave third-party apps with more data than they need. I read only snippets, so I cannot quote more. [primary, preprint][oauthhub]
- A 2026 audit of 2,890 marketplace OAuth app listings found 346 GitHub apps with access to code, 183 with access to actions and workflows, and 107 with access to organization settings. About 40 percent of flagged GitHub cases looked unrelated to the stated purpose. One-time snapshot. Secondary news report, not the audit itself. [measurement, secondary][ohauth]
- Cloud vendor data: in 2025, 59 percent of AWS IAM users had an active access key older than one year. Vendor survey of its own customers, so biased toward its user base. [vendor measurement][datadog]
- Developers pick broad managed policies or wildcards because writing exact ones costs time. This is a friction result, so lowering the cost of the narrow option is the lever. [measurement, opinion][serverless]

### 5. Workarounds when the process is slow
- Interviews (118) found employees invent their own "shadow security" practices when the official process blocks their work. These often have a reasonable security goal. Security teams are advised to learn from them. Not developer specific. [primary][shadowsec]
- A 2024 mixed-methods study (450 survey responses, 32 interviews) found risk-averse and risk-tolerant mindsets, and that people mix them. Not developer specific. [primary][shadowit]
- Implication: if a requester waits days, they will share a key, reuse an old one, or ask a colleague. Time to decision is part of the security outcome.

### 6. What helps an approver decide
Evidence is thin and mostly practitioner opinion. Items that appear in more than one source:
- Context of the request: who asks, for what system, for what purpose, for how long. [multiple][okta][zluri]
- Usage data: last used, how often used, what it touched. [vendor][okta]
- Consequence in plain words, not scope names. [primary, preprint][caper]
- Peer comparison: what similar people or teams have. [opinion][startwithidentity]
- Default that is safe: short expiry, narrow scope, and a clear "decline" path that does not cost the approver anything. [opinion, inferred]
- Proximity: sources say managers judge business need and resource owners judge entitlement correctness. Some say review order matters. No controlled study found. [opinion][zluri]

## Implications for the assignment

These are my recommendations for the approve or decline screen. Each one links to a finding above. They are guesses until tested.

Screen rules:
1. One request per screen. Show the decision first: who, which system, what the key can do, for how long. Put detail below. (findings 1, 6)
2. Say what the key can do in plain words and flag the dangerous part ("can delete data", "can read customer records"). Do not show only raw scope names. (findings 4, 6)
3. Show the narrower option next to the request. "Asked for: full access. Suggested: read only for 30 days." Make the narrow grant one click. (findings 4, 6)
4. Show last use and the owner's own history for renewals and re-requests: last used, calls in the past 30 days, unused scopes. (findings 2, 6)
5. Default to a short expiry. An approver who does nothing should not create a permanent key. (findings 4, 5)
6. Decline needs one click and a pick-list reason. The reason goes to the requester at once, with the next step. This lowers the cost of "no". (findings 2, 5)
7. No bulk "approve all". Allow bulk only for low-risk requests of the same type, and show a count. (finding 2)
8. Vary the layout of the warning part only for high-risk items, and keep it rare. Constant alarm colors will be ignored. (finding 1)
9. Tier the load. Auto-approve the lowest risk, route the middle to one named approver, escalate high risk to two. This keeps prompts few, which is the main lever. (findings 1, 2)
10. Show the approver how long the requester has waited and give a target time. Slow queues cause workarounds. (finding 5)

Signals that show rubber-stamping (for a dashboard or a brief):
- Approval rate per approver near 100 percent. The 95 percent and under 5 percent revoke figures are unverified vendor claims, so set our own threshold from the mock data.
- Median time on the screen per decision (for example under 10 seconds on a high-risk item).
- Approval of requests where the narrower option was offered and ignored.
- Bulk actions as a share of all decisions.
- Approvals later undone: keys revoked within 30 days, or keys that were never used.
- Approver queue size and age. Decisions batch up and get rushed at the deadline.
- Unused scope share on approved keys.

## Open questions
- Who should approve: the requester's manager, the resource owner, or a security owner? No controlled evidence found. Needs a user decision (Gate A).
- What approval rate counts as too high for a 500-person company? Needs our own mock thresholds, labelled as assumptions.
- Is the 93 percent prompt-approval figure real? It is second hand. Check the source before quoting it in the brief.
- The Caper and OAuthHub numbers were not read in full. Do not quote them until checked.
- Which actions may be auto-approved? Depends on the risk tiers defined in the metrics note.

## Tool log
| Tool | Status | Note |
|---|---|---|
| alphaXiv discover_papers | ok | 3 topic queries, 2026 preprints found |
| alphaXiv answer_pdf_queries | partial | returned page fragments, not answers. I used ctx_search on them. Numbers only where a fragment showed them. |
| WebSearch (standard) | ok | classic papers, vendor guidance |
| firecrawl, exa | not used | alphaXiv and WebSearch were enough for the time box |

Queries used generic topic words only. No assignment text was sent to any tool.

Limits: Most hard evidence is from browser warnings, Android permissions and agent prompts, not from enterprise key approval. Access review evidence is mostly vendor writing. Papers marked preprint were not peer reviewed.
