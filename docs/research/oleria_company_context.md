---
type: Research Note
title: "Oleria company context and vocabulary"
description: "What Oleria builds, who buys it, how it talks about non-human identities and access, and what that means for the API key assignment."
tags: [research, oleria, nhi, vocabulary]
generated: { by: claude-code/sonnet, at: 2026-12-20T21:52:00Z }
sources:
  - resource: https://www.oleria.com
    title: "Identity Governance for Humans, NHIs & AI Agents | Oleria"
  - resource: https://www.oleria.com/company
    title: "About Oleria | Identity Security & Governance for the AI Era"
  - resource: https://www.oleria.com/platform/nhi-governance
    title: "Non-Human Identity (NHI) Security and Governance | Oleria"
  - resource: https://www.oleria.com/guides/nhi
    title: "How to Secure Non-Human Identities: A Guide to NHI Security and Governance"
  - resource: https://www.oleria.com/outcomes/nhi-governance/nhi-ownership
    title: "Give Every Non-Human Identity an Owner | Oleria"
  - resource: https://www.oleria.com/outcomes/nhi-governance/non-human-identity-inventory-ownership
    title: "NHI Inventory: Know Every Non-Human Identity | Oleria"
  - resource: https://www.oleria.com/news/oleria-extends-identity-governance-to-ai-agents
    title: "Oleria Extends Identity Governance to AI Agents (18 Nov 2026)"
  - resource: https://www.geekwire.com/2025/seattle-security-startup-oleria-lands-19m-in-latest-funding-round/
    title: "Seattle security startup Oleria lands $19M in latest funding round (GeekWire, 7 Nov 2025)"
  - resource: https://docs.oleria.com/governance/access-requests
    title: "Access requests - Oleria Identity Security"
  - resource: https://docs.oleria.com/governance/approval-chains
    title: "Approval chains - Oleria Identity Security"
  - resource: https://in.linkedin.com/in/abhishek1846
    title: "Staff PM at Oleria (public LinkedIn headline, search snippet only)"
---

# Oleria company context and vocabulary

Checked: 2026-12-21

## Summary

- Oleria sells an identity governance platform. Its home page says: "Discover every identity, understand who has access to what, and enforce least-privilege governance across human, non-human identities, and AI agents."
- API keys are a named product topic. Oleria lists "service accounts, API keys, tokens, bots" as non-human identities (NHIs) and says it "assigns an owner, tracks activity and credential age, and reviews access so nothing keeps privileges after its purpose ends."
- Its main principles: one graph for all identities, an accountable owner for each one, proof of real use, and review that leads to a fix.
- Stage: over $60M raised (seed $8M, Series A $33M, $19M in late 2025). Jagadeesh Kunda is CEO. Jim Alkove is Executive Chairman. Headquarters: Bellevue, Washington.
- India: Oleria has a Bengaluru office and hires there (engineering, sales, design). The mentor is a Staff PM in Bengaluru (public headline).
- Oleria already ships access requests with approval chains, time-bound grants, access reviews and NHI ownership campaigns. A good answer must fit this model, not ignore it.

## Findings

### Product and names

- Current tagline: "Govern Every Access. Secure Every Identity." Page label: "The identity governance platform".
- Site title: "Identity Governance for Humans, NHIs & AI Agents". Older copy (funding profiles, seed-era posts) says "identity security" and "adaptive" or "autonomous" security.
- I did not find "Trustfusion" on the 2026 pages I read. Third-party profile sites (nhigovernance.com, search snippet) still use it. Treat it as an older or unverified name. Do not use it in the brief.
- Product terms on the site: "unified access graph", "Identity 360 for every NHI", "Access Graph inventory", "Last-used effective access", "access reviews", "campaigns", "Oleria AI Gateway" (launched 18 Nov 2026), "Oleria MCP", "Oleria API".
- Integrations: 40+ identity sources plus cloud (AWS, GCP), ServiceNow, Databricks and others. Findings can go "straight to tickets, with every fix verified before the finding closes."

### Buyers and customers

- Sales copy targets "CISOs, IAM leaders, and identity security buyers across enterprise and state/federal accounts" (from a public job post snippet).
- Customers shown: Vimeo and Aireon on the home page. Claimed results: "45 min to a full picture of access" and "217 orphaned accounts found on day one".
- The 18 Nov 2026 release cites a U.S. state agency with more than 3,300 NHIs, where 97% "had no owner on record". Treat these as vendor claims.
- Mandos lists about 75 employees. This is a third-party estimate, unverified.

### Funding, founders, location

- Company page: "over $60M across an $8M seed round (March 2023, led by Salesforce Ventures), a $33M Series A (led by Evolution Equity Partners), and a subsequent $19M round in late 2025."
- GeekWire (7 Nov 2025) confirms the $19M round from an SEC filing and the $60M total. It describes Alkove as a former chief trust officer at Salesforce.
- Company page now lists Jim Alkove as "Executive Chairman, Co-founder" and Jagadeesh Kunda as "Chief Executive". A Mandos timeline entry dates the CEO change to Sep 2026. I did not open the primary release for this date. Unverified.
- Founding year differs by source (2022 on Tracxn, 2023 on GeekWire). Avoid stating one.
- Bellevue, WA is the HQ in the Nov 2026 release. Older articles say Seattle.

### India and Bengaluru

- LinkedIn job listings show Oleria roles in Bengaluru: backend engineer (onsite), IT engineer, design engineer, AI applications engineer, SDR for EMEA/APAC.
- A public LinkedIn post by the mentor thanks the DSCI and Oleria teams for a collaboration on non-human identity governance. I did not open it. I use it only as a hint that India outreach exists.

### What Oleria says about NHIs, API keys and ownership

Short phrases from their pages:

- "Controls the access held by service accounts, API keys, tokens, bots, and other automated identities."
- Problems they name: "No one owns them" ("Creators move on, and their service accounts and keys stay behind"), "Dormant but privileged", "Credentials never rotate" ("Keys and tokens age for years without anyone noticing").
- "When a service account misbehaves or an auditor asks who approved an API key, someone has to answer." This is the closest match to the assignment.
- Ownership model: owners are "suggested from creation metadata, recent operator activity, and team structure, then confirmed in a campaign". Owners "can confirm or reject". If reviewers miss the deadline, ownership goes to "the fallback owner you set", recorded "as a system decision". Bulk reassign up to 200 NHIs.
- Coverage metrics they show: ownership coverage, orphans, elevated-privilege orphans, dormant orphans, NHIs with a single human owner.
- Evidence over claims: "Effective access shows the exact resources, consumers, and scopes each NHI exercised, with last-used dates." Credential age sits "beside access and owner".
- Filters in their NHI inventory docs: Orphan, Elevated privilege, Dormant, Password based.
- Guide text: NHIs "lack clear ownership, structured lifecycle management, and regular access reviews." AI assistants are "dramatically increasing the creation of NHIs".
- Release (18 Nov 2026): "Every non-human identity and AI agent gets an accountable owner, assigned automatically and reassigned when people leave." Also "Size the blast radius".

### Access requests, approvals and reviews (Oleria docs)

- Flow in their docs: employees browse a catalog and submit a request "with a justification". Approvers are notified "by email, Slack, or Microsoft Teams". Access is provisioned when every step is approved. "A denial at any step stops the chain".
- Approval chain: ordered steps. Methods: Manual, Conditional (auto-approve, route to human, or auto-deny by rule), Webhook, Always approve (with optional delay).
- Statuses include Revoked, Expired ("A time-bound grant reached the end of its duration"), Canceled, Superseded (an extension replaces the old grant).
- Admin overrides are allowed and "every override requires a" reason (text cut in my extract). Unverified detail.
- Access reviews are "structured, repeatable campaigns" that "route reviews to the right reviewers, and remediate what gets rejected."
- The docs overview contrasts "static point-in-time reviews" with "a continuously updated map ... governed by activity and usage data".

### Product principles visible in their content

1. One system for people, NHIs and agents, not a separate NHI tool. They contrast "standalone NHI tools find service accounts and keys. Oleria governs them alongside every other identity."
2. A named, accountable owner for every identity, with a fallback when people leave.
3. Decide from evidence of use (last used, dormant), not from a static list of permissions.
4. Continuous control over point-in-time review.
5. Close the loop: a finding is done only when the fix is verified.
6. Least privilege, with time-bound grants.

### Mentor (public role only)

- The email names a mentor. Public search shows a Staff Product Manager at Oleria in Bengaluru, headline "Building governance for every identity - Human, NHI, and AI". I opened no personal profile. No other data collected.
- Match to the person in the email is by name and employer. Likely but not proven.

## Implications for the assignment

Vocabulary to use in the brief and the call:

- Say "non-human identity (NHI)" once, then "API key". Use "owner", "orphaned", "dormant", "least privilege", "blast radius", "last used", "credential age", "access review", "approval chain".
- Say "owner" for the person accountable for a key. Do not use "admin" or "creator" for this role.
- Avoid "Trustfusion". Use "identity governance" for the category.

What Oleria will likely value:

- Every key has one named owner, and the design says what happens when that person leaves (fallback owner, recorded as a system decision).
- Approval depth scales with risk, using conditional rules, instead of one long chain for all keys.
- Expiry by default: time-bound keys, extension as a new request, visible credential age.
- Turn-off is a first-class flow, tied to last-used evidence and owner confirmation. It is not an afterthought.
- Metrics that match theirs: ownership coverage, orphans, dormant keys, keys past rotation age, time to approve, time to revoke.
- Decisions with reasons. State what was cut and why.

Risks of contradicting their view:

- Do not propose a separate NHI-only tool or process. Their position is one governance model for all identities.
- Do not rely on a yearly spreadsheet review. They call this point-in-time and weak.
- Do not make approvers decide without context (what the key reaches, last use). They push "context" and "effective access".
- Do not let requests go unowned or let a missed deadline leave a key with no decision. They always route to a fallback.
- Do not copy their UI or claim to know their internal design. Show a sound design for the fictional company.

## Open questions

- Is "Trustfusion" a retired product name, or a current module? Ask in the call, or leave it out.
- Exact date and source for the CEO change (Sep 2026) is unverified.
- Founding year: 2022 or 2023?
- How big is the Bengaluru team? No primary source found.
- Does the mentor lead identity governance, access requests, or NHI work? Only the headline is known.
- Which Oleria docs pages cover key rotation or expiry rules for NHIs? Not read in this pass.
