---
type: Decision
title: Who decides at each risk tier
description: Tier rules, default durations, role map for the five assignment roles, and fallback when a decider is slow.
tags: [decision, roles, tiers]
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-20T22:25:07Z }
---

# Who decides at each risk tier

Decided by the user at Gate A, 2026-12-21 (tool admin gate). Tier details by the orchestrator, revised 2026-12-21 after the wave 2, 3 and 4 reviews. The Tier 3 narrowing after the wave 4 review was made by the orchestrator while the user was away; the user should ratify it. This note wins over the tier tables in the research notes.

## Definitions
- Production system: a system that serves customers or moves money. Set per tool, not per key: GitHub, Salesforce, Zendesk, Datadog, PagerDuty, Snowflake and Stripe are production systems. Slack, Jira and Google Workspace are not. The tool admin's catalog can mark a sandbox or test-mode target as non-production. Environment is shown to the decider as context; it does not set the tier.
- Sensitive data: customer data, payment data, employee personal data, or private source code. Source code counts because it is a software company's most valuable asset.
- Org-wide scope: a scope that reaches every user, file, repo or record in the tool (for example read all Drive files, read every user's email address, org admin).

## Tiers (the highest factor wins)
| Tier | Rule | Decider | Default duration | Target time |
|---|---|---|---|---|
| 1 Low | Read-only, no sensitive data, not org-wide | Auto-approve, logged | 90 days | under 5 minutes |
| 2 Medium | Any other write (including production writes that touch no sensitive data), or read of sensitive data | The tool admin | 90 days | median under 4 working hours |
| 3 High | Admin or key-creating scope, org-wide scope, or write to sensitive data | Tool admin, then one security person | 30 days | median under 1 working day |
| Emergency | See [emergency path](emergency_path.md) | Self-serve, reviewed after | 4 hours | instant |

A requested duration above the tier default needs a reason, and the decider sees it. Every key renews by owner confirmation with a last-used check and no hard cap ([v1 scope](v1_scope.md)). A Tier 3 renewal goes back to the tool admin as one click.

## Who sets the tier
The requester never picks a tier. The form asks for plain actions and a target. A per-tool catalog maps each action to scopes and each target to a sensitivity. The tool admin owns their tool's catalog. Security owns the tier rules. A requester who describes the need wrongly gets a key that cannot do the job, not a lower tier.

## Pre-approved list
Security owns a pre-approved list. A Tier 2 request type (same tool, same scopes, same kind of target) that is approved as asked 10 times in a row with no narrowing can be added to it. Requests on the list are auto-approved and logged, like Tier 1. This is how the share that waits for a person shrinks over time.

## Why Tier 3 is narrow
Security is 3 people and cannot review every request. Tier 3 is kept to what can take over a tool, reach everything in it, or change customer, payment, employee or source data. A production write that touches none of these (for example posting a monitor or an incident note) stays with the tool admin, who knows the tool best.

## Roles
| Role | Decides | Sees |
|---|---|---|
| Requester | Purpose, scope, target, duration, owner and fallback owner | Status, expected time, decline reason, next step |
| Manager | Nothing in the path. Gets an FYI. Is the default fallback owner. | FYIs, their team's keys |
| Tool admin (1 or 2 per tool; the mock data names 2 for every tool) | Tier 2, and the first step of Tier 3. Approve as asked, approve narrower, or decline. | Plain-language scope, duplicates, the requester's existing keys and their last use |
| Security (3 people) | Second step of Tier 3. Reviews every emergency grant the next working day. Owns the tier rules. | Inventory, all decisions, rubber-stamp signals |
| IT | No decision. Runs the tooling and the leaver feed from HR. | Process health |

## Fallback when a decider is slow, and self-requests
Every tool has two admins (data/people.csv). A request with no decision at its target time goes to the second admin. At twice the target time it goes to the security person on duty. A request never waits on one person. Expected escalations to security are few, because the second admin catches most misses; the p90 target makes slips visible.
A tool admin never decides their own request. It goes to the second admin. A tool with only one admin sends the fallback and the admin's own requests to the security person on duty. A security person never does the security step on their own request; another security person does it. Assumption: a second admin is named for every tool at rollout.

## Load
Load comes from the Table A tier mix in data/stats.md, used as an assumption for new requests (new requests may lean more to read-only dashboards than surviving legacy keys). At 40 requests a month, data/stats.md gives tool admin and security counts. Workload is not the main risk. Speed is: every request that waits on a person is a reason to go around the process.

## Why tool admins
They create keys today with no review, so they are the bypass path. Making them the decider turns the bypass into the gate. They also know what a scope can reach, which a manager does not.

## Personal keys
Personal tokens an engineer makes in 2 minutes are out of scope for v1. Approved keys are issued by the tool admin as an app or machine-account token (for example a GitHub App), never as an engineer's personal token, so they survive when the engineer leaves. Assumption: tools that support an org-level token approval policy (for example GitHub fine-grained token approval) get it in v2. The bypass rate tracks the gap.

## Addendum 2026-12-21: limits are per person
The target times in the tables above are limits: 4 working hours for Tier 2 and 1 working day for Tier 3. Each person who gets the request has the full limit. So "twice the target" means one more limit for the second admin. In Tier 3 the security step starts a new limit. The goals are in [success metrics](success_metrics.md).
