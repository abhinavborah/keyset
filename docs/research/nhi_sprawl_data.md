---
type: Research Note
title: Industry data on key sprawl and leaks
description: Dated, sourced numbers on leaked, stale and unowned machine credentials, with five documented incidents, for framing an API key lifecycle design.
tags: [research, nhi, secrets, api-keys, sprawl]
generated: { by: claude-code/sonnet, at: 2026-12-20T22:18:00Z }
sources:
  - resource: https://blog.gitguardian.com/the-state-of-secrets-sprawl-2026/
    title: GitGuardian, The State of Secrets Sprawl 2026 (blog summary, 2026-03-17). Vendor data.
  - resource: https://www.securityweek.com/verizon-dbir-2026-vulnerability-exploitation-overtakes-credential-theft-as-top-breach-vector/
    title: SecurityWeek on the Verizon 2026 DBIR (2026-05)
  - resource: https://www.helpnetsecurity.com/2026/05/20/verizon-2026-dbir-findings/
    title: Help Net Security on the Verizon 2026 DBIR (2026-05-20)
  - resource: https://praesidia.ai/blog/nhi-agent-identity-ratio-2026-data
    title: Praesidia, How many non-human identities per human (2026-08-08). Secondary source for the CyberArk and Entro ratios.
  - resource: https://nhimg.org/articles/nhi-and-secrets-risk-is-widening-as-exposed-identities-outnumber-humans/
    title: NHI Mgmt Group on the Entro H1 2025 report (2026-05-31). Secondary source, vendor-linked.
  - resource: https://lp.entro.security/hubfs/Assets/Entro-Labs-2025.pdf
    title: Entro Labs, State of Non-Human Identities and Secrets (PDF file date 2024-09-12, titled 2025). Vendor data.
  - resource: https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/
    title: Okta Security, root cause of the support system access (2023-11-03)
  - resource: https://circleci.com/blog/january-4-2023-security-alert/
    title: CircleCI, security alert (2023-01)
  - resource: https://www.securityweek.com/sourcegraph-discloses-data-breach-following-access-token-leak/
    title: SecurityWeek, Sourcegraph breach after access token leak (2023-09-01)
  - resource: https://techcrunch.com/2024/01/26/mercedez-benz-token-exposed-source-code-github/
    title: TechCrunch, Mercedes-Benz token exposed source code (2024-01-26)
  - resource: https://www.huntress.com/threat-library/data-breach/dropbox-data-breach
    title: Huntress, Dropbox Sign breach summary (2025-10-25)
---

# Industry data on key sprawl and leaks

Checked: 2026-12-21

Revised: 2026-12-21 after review

## Summary

- Public leaks keep growing. GitGuardian counted 28.65 million new hardcoded secrets on public GitHub in 2025, up 34% (vendor data, 2026 report).
- Leaks are not fixed. 64% of secrets confirmed valid in 2022 were still valid in January 2026 (GitGuardian).
- Private code is worse. Internal repos are about 6 times more likely than public ones to hold hardcoded secrets, and about 28% of incidents start outside code, in Slack, Jira and Confluence (GitGuardian).
- Machine identities far outnumber people: 82 to 1 (CyberArk survey, 2025) up to 144 to 1 (Entro, H1 2025). The two figures use different methods.
- Ownership and cleanup fail. Entro found 91% of former-employee tokens never revoked and 40% of valid secrets unused (vendor data, older report).
- Verizon DBIR 2026: press coverage gave 13% for credential abuse and 31% for vulnerability exploitation. Unverified: a cited page did not confirm these figures.

## Findings

All vendor numbers are vendor data: the vendor sells a product in this space. They show direction and order of size, not exact truth. I did not find a median time to revoke in any source I could read (see Open questions).

### 1. Leaks in public repositories

Source: GitGuardian, State of Secrets Sprawl 2026 (5th edition, published 2026-03-17, covers 2025). Vendor data.

- 28.65 million new hardcoded secrets added to public GitHub commits in 2025. Up 34% year over year, the largest yearly jump the vendor recorded.
- Public GitHub commits grew 43% and active developers grew 33% in the same period.
- AI service secrets: 1,275,105 leaked, up 81%.
- AI-assisted commits (Claude Code) leaked at 3.2% vs 1.5% for public commits overall. The report says the human workflow, not the tool alone, causes this.
- 24,008 unique secrets in MCP config files on public GitHub. 2,117 were valid (8.8% of MCP findings).

### 2. Leaks that stay valid

Same source, same report.

- In the 2025 edition, nearly 70% of credentials confirmed valid in 2022 were still valid in January 2025.
- Retested in January 2026: still above 64% valid. A leaked key that nobody revokes can stay live for years.
- 46% of critical secrets are missed if you only prioritize by "is it still valid" checks.
- Median time to revoke: not stated in the pages I read. Unverified.

### 3. Beyond public code

Same source, same report.

- Internal repos: about 6 times more likely than public repos to contain hardcoded secrets.
- About 28% of incidents come entirely from outside repos (Slack, Jira, Confluence). These are 13 percentage points more likely to be critical than code-only leaks. People paste keys into tickets and chats during urgent fixes.
- Shai-Hulud 2 supply chain attack (November 2025): 6,943 compromised machines held 294,842 secret occurrences. A share of those machines were CI/CD runners, not laptops (exact share not captured).

### 4. Ratio of machine to human identities

- CyberArk, 2025 Identity Security Landscape: 82 machine identities per human. A survey of 2,600 security decision makers at organizations of 500 or more employees. Vendor data. Source used here is a secondary page (Praesidia, 2026-08-08), not the CyberArk report itself.
- A 2026 CyberArk and Palo Alto Networks page states 109 to 1 (2026 Identity Security Landscape). Vendor data, seen only as a search snippet, not read in full.
- Entro Labs, H1 2025: 144 to 1, counted in its customers' environments. Machine identities up 44% in one year, the ratio up 56%. Vendor data, via secondary pages (Praesidia, NHI Mgmt Group).
- The numbers differ because one is a survey and one is a count in one vendor's customer base. Cite the range, not an average.
- Relevant size: CyberArk's survey population (500 or more employees) matches a 500-person company. At 82 to 1, 500 people imply about 41,000 machine identities. This is my arithmetic, not a vendor claim. Treat as an upper-order guess for a software company. This implies a very large count that contradicts a mock scenario of about 600 keys, so do not use the ratio in recommendations.

### 5. Ownership, staleness, permissions

Source: Entro Labs, first Entro Labs publication, PDF dated 2024-09-12 and titled "2025 State of Non-Human Identities and Secrets". Vendor data. The PDF text came out in scrambled layout, so I matched labels to numbers by reading order. Check against the original before quoting.

- 91% of former-employee tokens are never revoked.
- 40% of valid secrets are not used by any application workload.
- 60% of secrets are shared across several applications.
- 62% of secrets are duplicated and stored in more than one place.
- 90% of tokens have more access than they need (label placement uncertain, treat as unverified).
- 44% of tokens are exposed in the wild (label placement uncertain, treat as unverified).
- Entro H1 2025 (via NHI Mgmt Group): 43% of exposed secrets are found outside code, and 1 in 20 AWS machine identities has full admin rights.
- No source I read gave a clean "share of keys with no owner" figure. Unverified.

### 6. Credential misuse in breaches

Source: Verizon 2026 Data Breach Investigations Report, covering 2025. Read through SecurityWeek and Help Net Security, not the report itself. Not vendor marketing data, but not a primary read. The 13%, 31% and 48% figures below are unverified: a cited page did not confirm them. The 95 days and 23% figures are confirmed.

- Credential abuse: 13% of breaches (unverified). It was the top entry point in the 2025 DBIR.
- Vulnerability exploitation: 31% of breaches (unverified), first time in 19 years it beat stolen credentials.
- Third-party involvement in breaches: 48% of the total, up 60% year on year (unverified).
- Infostealers feed ransomware: half of ransomware victims with a prior credential leak were hit within 95 days.
- Only 23% of third-party organizations fully fixed missing or weak MFA on cloud accounts. Weak passwords and permission errors take close to eight months to fix for half of all findings.

### 7. Documented incidents

- Jan 2023, CircleCI: Stolen session token from an engineer laptop led to access to customer secrets. Customers had to rotate tokens (AWS keys, GitHub OAuth). Source: circleci.com alert, 2023-01.
- Aug 2023, Sourcegraph: An engineer leaked an admin access token. Found on 2023-08-30 after an API usage spike. Source: SecurityWeek, 2023-09-01.
- Oct 2023, Okta support system: A service account credential was saved in a personal Google profile on a work laptop. Service account disabled 2023-10-17. 134 customers had a file accessed. Source: Okta, 2023-11-03.
- Jan 2024, Mercedes-Benz: A leaked security key gave unrestricted access to source code (reported 2024-01-26). Source: TechCrunch.
- Apr 2024, Dropbox Sign: A service account in the back end was compromised. Detected 2024-04-24. Customer data in a database was exposed. Source: Huntress summary, 2025-10-25.

Notes: Sourcegraph, Mercedes and Dropbox details come from search snippets, because those pages blocked a full read. Re-read before quoting. Okta and CircleCI details come from the company's own pages.

## Implications for the assignment

The brief must use the mock-data numbers for the Problem section. Use at most one industry line in the brief. The rest is for the call.

One line for the brief: **64% of secrets valid in 2022 were still valid in January 2026** (GitGuardian, vendor data, 2026). Symptom: keys are created but not turned off. This supports a default expiry date on every key and an owner who must renew it.

Supporting context for the call:

- Entro Labs: 91% of former-employee tokens never revoked, and 40% of valid secrets unused. Do not headline these. The label placement is uncertain and the report is older vendor data (PDF dated 2024-09-12). Symptom: keys outlive the person and the need. This supports tying key ownership to the HR leaver event and a "last used" check that triggers shut-off.
- Credential abuse was cited at 13% of breaches in the Verizon 2026 DBIR (unverified), and Okta (2023) and Dropbox Sign (2024) were both hit through a service account.
- The 82 to 144 machine identities per human ratio is not used in recommendations (see Findings, section 4).

Source trust, in order: Verizon DBIR (neutral, large sample), then company postmortems (Okta, CircleCI), then GitGuardian (large public data set, but it sells scanning), then CyberArk and Entro (vendor surveys and customer-base counts). I went deep on GitGuardian and the DBIR because they feed a number I can quote. I stayed shallow on the vendor ratios because the methods differ and I only had secondary pages.

## Open questions

- Median time to revoke after a leak: not found. Check the full GitGuardian 2026 report or an older edition.
- Share of keys with no owner: not found. Check the full CyberArk or Astrix report.
- The CyberArk 82 to 1 and Entro 144 to 1 figures were read through secondary pages. Open the original reports before quoting in the interview.
- The Entro PDF date (2024-09-12) does not match its "2025" title. Confirm which report year to cite.
- DBIR numbers come from press coverage. Confirm 13%, 31% and 48% in the report itself.
- Shai-Hulud 2 CI/CD runner share was not captured.
