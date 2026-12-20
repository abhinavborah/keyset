---
type: Research Note
title: Metrics and risk tiering for access requests
description: How to measure an access or credential request process, how to tier requests by risk, and what to recommend for an API key request process.
tags: [research, metrics, risk-tiering, api-keys, access-requests]
generated: { by: claude-code/sonnet, at: 2026-12-20T22:20:00Z }
sources:
  - id: nhimg-rubber
    resource: https://nhimg.org/access-review-rubber-stamping-guide
    title: "Access Review Rubber-Stamping: Measure and Fix It (NHI Mgmt Group, updated 2026-11-27)"
  - id: nhimg-keys
    resource: https://nhimg.org/api-key-management-guide
    title: "API Key Management Guide: Lifecycle Best Practices (NHI Mgmt Group, updated 2026-10-24)"
  - id: multiplier-jit
    resource: https://multiplierhq.com/blog/risk-adaptive-just-in-time-access-policy-approval-playbook
    title: "Risk-Adaptive Just-In-Time Access: A Playbook (Multiplier, 2026-04-06)"
  - id: multiplier-sla
    resource: https://multiplierhq.com/blog/what-slas-should-apply-to-it-offboarding-approval-processes
    title: "Access Request SLAs: Set Risk-Based Approval Targets (Multiplier, 2026-08-01)"
  - id: github-pat
    resource: https://docs.github.com/en/organizations/managing-programmatic-access-to-your-organization/setting-a-personal-access-token-policy-for-your-organization
    title: Setting a personal access token policy for your organization (GitHub Docs)
  - id: stripe-rak
    resource: https://docs.stripe.com/keys/restricted-api-keys
    title: Restricted API keys (Stripe Docs)
  - id: okta-conditions
    resource: https://help.okta.com/oie/en-us/Content/Topics/identity-governance/access-requests/rcar-conditions.htm
    title: Access request conditions (Okta Documentation)
  - id: restruggle
    resource: https://restruggle.com/blog/guardrail-metrics-for-product-decisions
    title: "Guardrail Metrics: Definition and Examples (reStruggle, 2026-09-02)"
  - id: youattest
    resource: https://youattest.com/insights/access-review-metrics-that-actually-matter/
    title: Access Review Metrics That Actually Matter (YouAttest, 2026-11-20, search snippet only)
---

# Metrics and risk tiering for access requests

Checked: 2026-12-20

Revised: 2026-12-21 after review

## Summary

- Measure four clocks, not one: intake, decision, fulfillment, removal. A single "time to close" hides the broken step.
- The most useful failure signals are bypass rate (keys made outside the process) and on-time removal. Speed alone can look good while control fails.
- Rubber-stamping is measurable from decision logs: approval rate, decision latency, burst approvals, and an independent re-check sample.
- Tier by blast radius and reversibility: action (read, write, admin), data sensitivity, environment, scope breadth, lifetime. Auto-approve only the low end, with a short expiry.
- Real products split the same way: no approval for public or read-only, owner approval for write or sensitive, extra proof for admin or production.
- Recommended set for a take-home brief: 3 headline metrics (time to name a key's owner in a monthly drill, median time to grant by tier, bypass rate) plus 3 guardrails. Share of keys with owner and purpose is a lagging outcome metric: track it, but do not headline it.

## Findings

### 1. What to measure

Sources agree on one point. Completion and speed numbers prove the process ran. They do not prove it was safe. The SLA article says closing a request "proves the grant happened" but says nothing about whether access ended on time.[^1]

Four clocks (Multiplier SLA article):
- Intake: time to a complete request.
- Decision: time for the right owner to approve or deny.
- Fulfillment: time from approval to a working key.
- Removal: time from expiry, denial, role change or exit to the key being dead.

Candidate metrics. Type: L = leading (predicts a future problem), G = lagging (result after the fact), C = guardrail or counter metric (protects against gaming the main number).

| Metric | Definition | Type | Notes |
|---|---|---|---|
| Time to grant, median and p90 | Request submitted to working key, by tier | G | Report p90 because a fast median can hide a long tail. Split by tier. |
| Share auto-approved | Requests granted with no human step / all requests | L | Rises if tiering works. Pair with the bypass and expiry guardrails, or it only shows a loosened gate. |
| Bypass rate | Keys found by discovery with no matching approved request / all live keys | C | Strongest failure signal. Needs discovery (secret scanning, provider key lists, gateway logs). Rises if the process is too slow or too hard. |
| Keys with owner and purpose | Live keys with a named owner and stated purpose / all live keys | G | NHI Mgmt Group lists this first, target "up, towards 100%".[^2] It is a lagging outcome metric. |
| Revoked or expired on time | Keys removed by their end date / keys that reached an end date | G | Measures the fourth clock. Also track keys past their rotation date. |
| Emergency path usage | Break-glass grants / all grants, plus share reviewed within a set time | C | A high share means the normal path is too slow. An unreviewed share means no control. |
| Approver decline or override rate | Declines, and approvals changed after review / decisions | L | Near zero can mean rubber-stamping. Very high can mean unclear rules for requesters. |
| Rubber-stamp signals | See section 2 | L | Computed per approver and compared with peers. |
| Re-request rate | Requests repeated for the same need within 30 days / requests | L | Shows scope too narrow, expiry too short, or a rejected request with no reason. (My own definition. Not found as a named metric in the sources.) |
| Keys with no restriction | Live keys with no scope or network limit / live keys | L | Blast radius of a leak.[^2] |

Related vendor lists: the Multiplier JIT playbook names mean time to grant, percent auto-approved, revocation success rate and audit exceptions.[^3] The YouAttest piece (seen as a search snippet only, not read in full) names revocation rate, rubber-stamp rate, orphaned accounts and remediation time.

### 2. Detecting rubber-stamping

NHI Mgmt Group gives formulas with thresholds. It calls them "starting points; tune them to your baseline", so treat the numbers as unverified defaults.[^4]

- Approval rate per approver: 100% over 50 or more items, two campaigns in a row.
- Revocation or decline rate below the 10th percentile of peers.
- Decision latency: median under 5 seconds between decisions on items that have usage data to read.
- Burst approvals: more than 30 approvals in any 60 second window.
- Re-performance sampling: an independent person re-decides a sample of approved items, weighted to privileged and dormant access. The share they would have decided differently is the disagreement rate.

The same guide warns that a single signal misleads. A fast approver may be reading well, and a slow approver may still approve stale access. Combine at least three signals before acting. Compare against peers, not a global average.

For a small process with few requests, sample sizes are low. Percentages on fewer than about 20 decisions are noise. Report counts next to rates. (My judgment.)

### 3. Risk tiering models

Factors that appear across sources:

| Factor | Low risk | High risk |
|---|---|---|
| Action | Read | Write, then admin (can create other keys or change access) |
| Data sensitivity | Public or internal | Customer data, payments, secrets, personal data |
| Environment | Sandbox, test, non-production | Production |
| Scope breadth | One resource or endpoint | Whole account or all resources |
| Lifetime | Hours to days, auto-expiring | Long-lived or no expiry |

Sources: Stripe restricted keys give none, read or write per resource, and write includes read. Live mode uses restricted keys with chosen permissions, and sandbox keys are unrestricted only inside the sandbox.[^5] A search-result summary from a JIT tools roundup says to auto-approve low-risk, non-production access with a short limit, and keep humans for production writes, identity admin roles and sensitive reads. I did not open that page, so treat it as unverified.

Scoring pattern (Multiplier JIT playbook): pick 4 to 5 signals easy to fetch at request time, give each points, cap the score, define low, medium and high ranges, map each range to an approval path and a time window, and log score, decision and expiry with the request.[^3] Its example matrix, which the author calls "in my experience", not a standard:
- Low: auto-approve, up to 6 hours, log everything.
- Medium: step-up control or owner approval, up to 24 hours.
- High: human review, short window, maybe break-glass with extra proof.

The same vendor claims risk-adaptive approval cuts low-risk review volume by 50 to 70 percent. That is a vendor claim with no cited study. Do not quote it as fact.

### 4. How real products decide auto vs human

- GitHub: an organization chooses whether fine-grained tokens need administrator approval. Without approval required, tokens can use organization resources, and they can always read public resources without approval.[^6] Owners get a daily email of tokens awaiting approval. Lesson: public or read-only needs no gate, and queue notices are batched.
- Stripe: access is shaped at creation by per-resource permission, not by a later approval. The tier is in the key itself.[^5]
- Okta Identity Governance: a super admin sets access request conditions: who can request, what access level, for how long. Access is auto-revoked at expiry. Approval sequences are reusable, and they may contain no approval task (so auto-approve) even for some admin role conditions.[^7]
- Multiplier SLA article: four tiers named standard, sensitive, elevated, emergency, with faster decision, shorter duration and stricter removal as risk rises. It says target minutes can change but the ordering should not, and that requester seniority should not set the target.[^1]

Common pattern: seniority should not set the target (Multiplier).[^1] Note that some tools route by requester type (employee vs contractor), so "who is asking" can still matter as a signal. It should not be about rank.

### 5. How strong PM briefs present metrics

From the guardrail and leading/lagging sources, not from any real brief (I found no public example of a graded take-home brief):[^8]
- One success metric that shows the outcome, one leading metric that moves sooner, and one guardrail that catches harm.
- Each metric has a definition, a baseline or starting estimate, a target, and a time horizon.
- A guardrail comes with a stop rule: what value makes the team stop, hold or investigate. reStruggle says to choose guardrails before rollout and agree what result would trigger action.
- Lagging metrics can hide early trouble, so pair each with a leading one.
- Targets are labeled as assumptions when there is no baseline.

## Implications for the assignment

### Recommended metric set

Headline (show these three, chosen from the four below):

1. Time to name a key's owner and reach them, in a monthly drill of 5 keys. Target: under 15 minutes, against 3 days today (the leaked-key incident). This is the real-problem metric (see docs/decisions/real_problem.md). Type: lagging.
2. Median and p90 time to grant, by tier. Example targets: Tier 1 under 5 minutes (auto), Tier 2 median under 4 working hours, Tier 3 median under 1 working day (see docs/decisions/decision_roles.md). Type: lagging. Fails if p90 is over 2x the median, or Tier 2 and 3 targets slip for two weeks.
3. Bypass rate: keys found live with no approved request, over all live keys. Example target: under 5% at 90 days, falling each month. Type: counter metric, and the main failure warning. If it rises, the process is too slow or too hard.
4. Keys with a named owner and stated purpose. Example target: 95% at 90 days, 100% of new keys at creation. Type: lagging outcome. Supporting line only, because the PDF asks for 2 or 3 numbers.

Guardrails (show these three, with a stop rule):

- Revoked or expired on time: 98% or higher. Below 90% means expiry is not enforced.
- Rubber-stamp signal: any approver with a 100% approval rate over 20 or more decisions, or median under 10 seconds per decision, goes to a re-check sample. (Thresholds are my adaptation of the NHI Mgmt Group defaults, scaled down for a small company. Mark as assumption.)
- Emergency path usage: under 5% of grants, every one reviewed within 2 working days.

Also track, but do not headline: share auto-approved (expect 50 to 70% of requests for a 500-person company, an assumption), approver decline rate, re-request rate.

All targets above are my proposals. They are not from a source. State them in the brief as starting targets to tune after 30 days of data.

For the brief, the PDF asks for 2 or 3 numbers with at least one warning signal. Use metrics 1 to 3, and name bypass rate as the warning. Show metric 4 as a supporting line. Put the guardrails in one line each.

Superseded 2026-12-21: the tier rules, lifetimes and review times in the decision notes (docs/decisions/decision_roles.md and success_metrics.md) win over this section.

### Recommended tier model

Score on two questions first: what can the key do, and what can it reach. Then apply lifetime.

| Tier | Typical request | Path | Max lifetime |
|---|---|---|---|
| 1 Low | Read-only, non-production or public data, one resource | Auto-approve. Log owner and purpose. | Expiry plus owner-confirmed renewal, with a last-used check. No hard cap. |
| 2 Medium | Write in non-production, or read of internal or sensitive data in production | Key owner's manager or the service owner approves | 90 days |
| 3 High | Write or admin in production, customer or payment data, broad scope | Service owner plus security approval, written purpose | 30 days, then re-approve |
| Emergency | Urgent production fix | Break-glass: instant, auto-expires in 4 hours, mandatory review | 4 hours |

Rules:
- Any admin or key-creating scope is Tier 3 regardless of other factors. This conflicts with the emergency path, which grants at once. docs/decisions/emergency_path.md resolves it: emergency is capped at write, and admin scope needs on-call tool admin approval within 15 minutes.
- Tier 1 has no hard lifetime cap, because a hard cap breaks keys something depends on. Renewal follows docs/decisions/v1_scope.md item 3: reminders before expiry, one-click owner renewal that shows last used, and no renewal of keys unused for 90 days without a reason.
- Highest factor wins. One high factor moves the whole request up.
- Every tier has an expiry. No key without an end date.
- The tier is shown to the approver with the reason, so the decision needs no guesswork.
- Lifetimes and the 4 hour window are my proposals. Only the ordering (higher risk, shorter window) is supported by sources.

## Open questions

- What does the assignment's mock data allow us to compute? Time stamps are needed for time to grant, and a "found by discovery" flag for bypass rate. Check once the tables exist.
- Does the user want 2 or 3 headline numbers? The PDF says 2 or 3. This note recommends 3 plus guardrails.
- Who approves Tier 2: the requester's manager, or the owner of the data? Depends on the approver decision at the next gate.
- Is a 5% bypass target credible with no baseline? Likely needs a "baseline first" line in the brief.
- Not verified: the 50 to 70% auto-approve claim, the exact rubber-stamp thresholds, and the JIT roundup summary. All are vendor material.

[^1]: Multiplier SLA article, tiers named standard, sensitive, elevated, emergency.
[^2]: NHI Mgmt Group API key guide, "Metrics that show progress" table.
[^3]: Multiplier JIT playbook, tier matrix and signal scoring steps.
[^4]: NHI Mgmt Group rubber-stamping guide, signal table.
[^5]: Stripe docs on restricted API keys.
[^6]: GitHub docs on the personal access token policy.
[^7]: Okta documentation on access request conditions and approval sequences.
[^8]: reStruggle guardrail metrics article. Leading and lagging framing is common practice, the reStruggle snippet covers guardrails only.
