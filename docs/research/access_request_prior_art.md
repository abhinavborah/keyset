---
type: Research Note
title: Access request and key governance prior art
description: How access request tools and non-human identity tools handle requests, approvals, expiry, ownership and revocation, and what an API key request design should borrow.
tags: [research, prior-art, access-requests, nhi, api-keys]
generated: { by: claude-code/sonnet, at: 2026-12-20T21:38:42Z }
sources:
  - resource: https://www.c1.ai/docs/product/admin/policies
    title: Policies - C1 (ConductorOne) docs
  - resource: https://www.c1.ai/docs/product/admin/emergency
    title: Enable emergency access requests - C1 docs
  - resource: https://docs.opal.dev/docs/end-user-faq
    title: Access Request FAQs - Opal Security Docs
  - resource: https://docs.opal.dev/integrations/slack
    title: Slack - Opal Security Docs (search snippet only)
  - resource: https://help.okta.com/en-us/Content/Topics/identity-governance/access-requests/ar-request-create.htm
    title: Request creation and approval - Okta Documentation
  - resource: https://docs.beyondtrust.com/entitle/docs/entitle-for-slack-end-users
    title: Entitle for Slack - BeyondTrust docs (search snippet only)
  - resource: https://docs.lumos.com/for-employees/for-your-workforce/approving-access-requests
    title: Approve or Deny an Access Request - Lumos docs
  - resource: https://lp.entro.security/hubfs/Assets/NHI-Ownership-Solution-Brief.pdf
    title: NHI Ownership Solution brief - Entro (vendor brief)
  - resource: https://www.oasis.security/solutions/governance
    title: NHI Lifecycle Governance and Management - Oasis Security (vendor page)
  - resource: https://www.gitguardian.com/nhi-governance
    title: NHI Governance - GitGuardian (vendor page, search snippet only)
  - resource: https://astrix.security/use-cases/lifecycle-management/
    title: NHI Lifecycle Management - Astrix (vendor page, search snippet only)
  - resource: https://cloudsecurityalliance.org/articles/decommissioning-orphaned-and-stale-non-human-identities
    title: Decommissioning Orphaned and Stale Non Human Identities - Cloud Security Alliance (search snippet only)
---

# Access request and key governance prior art

Checked: 2026-12-20

## Summary

- Mature access request tools share one shape: a catalog, a short request form, a policy that picks the approval route, and a time limit on the grant. Every tool checked has the time limit.
- Approval routes are rules, not people. Rules check who asks and what they ask for. Low risk requests auto-approve. Higher risk requests go to a manager, the resource owner, or two steps.
- Slack or Teams is the default place to approve. The approver sees the context in the message and acts in one click.
- Non-human identity (NHI) tools start from inventory, then fix ownership. Every secret gets a primary owner and fallback owners, because owners leave.
- Stale, unused and orphaned keys are found by comparing the inventory to usage and to the HR or identity directory. Recertification asks the owner to justify the key again.
- The gap between the two groups is the design space: request tools govern people asking for access, NHI tools govern keys after they exist. Few tools join the request, the owner and the key as one record (unverified, no tool was tested hands on).

## Findings

### How deep and which sources

Primary product docs were trusted most: C1, Opal, Okta, Lumos. They describe real behavior. Vendor marketing pages for NHI tools were used for concepts only, since they claim outcomes. Several pages were read as search snippets, not in full. These are marked below. No product was tested hands on. Sym and Indent were not found in current docs in this pass and are not covered (unverified status of both products).

### Request forms

- Opal request form fields: reason (an admin can set a minimum word count), timeline (preset or custom duration), start date (blank means start on approval), and an option to expire access when a linked ticket closes.[^opal]
- Lumos: the approver sees the requester, the app, the access level and a reason. The approver can edit the access level down, not only approve or deny.[^lumos]
- Okta: requests come from request types or conditions. Request types show as tiles on the user dashboard. A user can request on behalf of another user. Requests can be marked private.[^okta]
- Pattern: the form is short. The system fills in who and what. The user supplies reason and duration.

### Who approves

- C1 policy rules can send for approval, auto-approve, auto-deny, or hand off to another policy. One example policy auto-approves employees and sends contractors to a manager. Another needs a team lead and then the AWS account owner.[^c1]
- C1 can require a different approver at each step, fall back to admins when none is found, and require a written reason to approve or deny.[^c1]
- C1 steps can also wait for an outside event, for example finished security training.[^c1]
- Opal: the requester can see reviewers, send a reminder, cancel, or escalate to the skip-level manager.[^opal]
- Pattern: approver is chosen by rule from requester type, resource and risk. A stuck request has an escalation path.

### Time-bound access, renewal, forfeit

- Opal revokes access automatically when the time limit ends. For grants over 24 hours it sends reminders one day and one hour before expiry, so the user can extend. Users can forfeit access early from a My Access page.[^opal]
- Pattern: expiry is the default, renewal is a user action with a reminder, and early release is one click.

### Slack and Teams flows

- Opal supports request, track, review and extend from Slack with a slash command. Notices also work in Teams and Google Chat.[^opal]
- Okta supports requests from the dashboard, Slack and Teams. Requesters can cancel before anyone acts.[^okta]
- Lumos supports approve, deny and edit in Slack, plus a thread with the requester to ask for more information. A repeat click does not approve twice.[^lumos]
- Entitle needs a one-time sign-in from Slack before the first request, as an identity check (search snippet only).[^entitle]
- Pattern: approve in chat, keep the full audit record in the web app.

### Emergency and break-glass

- C1 lets admins enable emergency access on chosen entitlements. A separate request policy defines the faster, lighter review. The docs suggest several emergency policies with different review levels, matched to how sensitive the entitlement is.[^c1e]
- Pattern: emergency is a named, narrow path with its own policy and its own audit tag. It is not a skipped approval.

### Offboarding and reviews

- C1 has a revoke policy type. Example: a leaver change routes to the manager to confirm before access is removed. It also has review policies that route to app owners.[^c1]
- Oasis runs recertification campaigns that ask each identity owner to justify the identity again, and decommissions what nobody justifies.[^oasis]

### Non-human identity and secrets tools

- Entro (now shown under SailPoint on its site): ownership attribution gives each secret one primary owner plus two fallback layers. It reads identity providers, where the secret was exposed, cloud IAM and logs. Example: a leaked token maps from commit author to repo admin to org owner. The brief says missing ownership delays response, especially when the owner has left.[^entro]
- Oasis: assigns owners to each NHI with heuristics, then ties owners to rotation, risk work and decommission.[^oasis]
- Astrix (now linked to Cisco): keeps a secrets inventory showing owner, usage, permissions and rotation policy. Its lifecycle page says expired or orphaned secrets and service principals go unaddressed without clear ownership (snippet only).[^astrix]
- GitGuardian NHI Governance: finds stale, over-privileged and unused secrets, and finds duplicate secrets across vaults, then semi-automates rotation (snippets only).[^gg]
- Entro also stresses vaulting on creation and offboarding idle tokens (snippet only).
- Cloud Security Alliance: human lifecycles are well defined, NHI lifecycles are often not, so orphaned identities persist (snippet only).[^csa]
- Aembit, Token Security and Clutch: only seen in comparison pages. Aembit is described as runtime enforcement with short-lived credentials, not an inventory. No further claims are made here (unverified).
- Market note: vendor blogs say several NHI startups were acquired in 2026. Treat this as unverified, it does not change the design.

### Pattern table

| Pattern | Who uses it | Why it works | Cost |
|---|---|---|---|
| Short form: reason plus duration, rest prefilled | Opal, Lumos, Okta | Fast to fill, approver gets context | Low |
| Policy rules pick the route from requester and resource | C1, Okta, Lumos | Same rule every time, no ad hoc routing | Medium to set up |
| Auto-approve low risk, human approve the rest | C1, Lumos | Cuts approver load, keeps humans for risk | Needs a risk label per resource |
| Time-bound grant with auto revoke | Opal, C1, Lumos | Removes the need to remember to clean up | Needs renewal flow |
| Expiry reminder with one-click extend | Opal | Stops outages from silent expiry | Low |
| Approve in Slack or Teams, record in web app | Opal, Okta, Lumos, Entitle | Meets people where they work | Integration work |
| Approver can edit scope, not only yes or no | Lumos | Avoids a deny and re-request loop | Low |
| Escalate to skip-level or fallback admin | Opal, C1 | Stuck requests do not block | Low |
| Named emergency path with its own policy | C1 | Speed with a clear audit trail | Medium |
| Primary owner plus fallback owners per secret | Entro, Oasis | Owner leaves, key still has a human | Needs directory data |
| Inventory compared to usage to flag stale or orphaned | Astrix, GitGuardian, Entro | Finds keys nobody asked about | Needs usage data |
| Owner recertification campaign | Oasis, C1 reviews | Keeps the inventory true over time | Owner time |
| Leaver event triggers owner change or revoke | C1 (revoke policy) | Offboarding is the main orphan source | Needs HR feed |

### Anti-patterns

- Free-text request with no resource, scope or duration. The approver must ask follow-up questions.
- Approver chosen by hand per request. Routing drifts and requests stall.
- Permanent grants by default. Cleanup depends on memory.
- Emergency access as a general bypass with no tag and no later review.
- One owner field with no fallback. It points at a person who left.
- Inventory built once and never recertified. It goes stale in months.
- Approval only in a web console the approver never opens.
- Rotation with no owner to run it, causing outages (Entro states rotation done wrong causes disruption, vendor claim).
- Treating every request as high risk. Approvers rubber-stamp, and the control stops meaning anything.

## Implications for the assignment

Recommendations. They assume the assignment is a request, approve and turn-off process for API keys. Check against the PDF before use.

1. Borrow the short form. Fields the requester types: purpose, which system or scope, duration. The system fills in requester, team, manager and date. Add a required owner for the key.
2. Borrow rule-based routing with two or three risk tiers. Low risk auto-approves with a short expiry. Medium goes to the manager or key owner. High adds security. Keep the rule table visible on one screen.
3. Make expiry the default and renewal a reminder. Borrow Opal's day-before and hour-before reminders. For keys, a lapse breaks a service, so add an earlier reminder (this is a judgment, not from a source).
4. Put approve and deny in Slack or Teams, with an Edit-scope action as in Lumos. Keep the audit record in one web view.
5. Borrow primary owner plus fallback owner for every key, and a leaver trigger that reassigns or revokes. This is the strongest idea from the NHI tools and the weakest in the request tools.
6. Include a named emergency path with a short expiry and an automatic follow-up review. Do not skip approval silently.
7. Show the offboard flow: owner leaves, keys flagged, new owner confirms or the key is revoked after a grace period.
8. Skip for a prototype: AI approval agents, discovery scanners, runtime secretless access, and compliance dashboards. They add scope and do not show in a clickable flow. Mention as future work only.
9. Use the inventory view from NHI tools as the "turn off" surface: owner, last used, expiry, duplicate flag, status. A stale and duplicate flag is cheap to show with mock data.

## Open questions

- Which approver does the assignment name: manager, key owner, security? This decides the tiers in item 2.
- Does the company have a usage signal for keys (last used)? Stale detection depends on it.
- Is a shared or team-owned key allowed? Most tools assume a human owner per secret.
- Who runs rotation after approval: requester, owner or platform team?
- Unverified: Okta approval sequence details, Entitle request fields, Lumos expiry rules, Sym and Indent behavior. Read the full docs before citing any of them in the brief.

[^opal]: Opal Security docs, Access Request FAQs, https://docs.opal.dev/docs/end-user-faq, read 2026-12-20.
[^lumos]: Lumos docs, Approve or Deny an Access Request, read 2026-12-20.
[^okta]: Okta docs, Request creation and approval, read 2026-12-20. Approval sequence pages were not read in full.
[^c1]: C1 docs, Policies, read 2026-12-20.
[^c1e]: C1 docs, Enable emergency access requests, read 2026-12-20.
[^entitle]: BeyondTrust Entitle docs, Entitle for Slack, search snippet 2026-12-20.
[^entro]: Entro NHI Ownership Solution brief (vendor), read 2026-12-20.
[^oasis]: Oasis Security governance page (vendor), read 2026-12-20.
[^astrix]: Astrix lifecycle page, search snippet 2026-12-20. The page redirected to a Cisco page when scraped.
[^gg]: GitGuardian NHI Governance page, search snippet 2026-12-20.
[^csa]: Cloud Security Alliance article, search snippet 2026-12-20.
