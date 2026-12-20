---
type: Decision
title: Who decides at each risk tier
description: Role map for the five assignment roles, tier rules and monthly load.
tags: [decision, roles, tiers]
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-20T21:54:07Z }
---

# Who decides at each risk tier

Decided by the user at Gate A, 2026-12-21 (tool admin gate). Tier details by the orchestrator.

## Tiers (highest factor wins)
| Tier | Rule | Decider | Target time |
|---|---|---|---|
| 1 Low | Read-only, non-sensitive data, one resource | Auto-approve, logged | under 5 minutes |
| 2 Medium | Write in non-production, or read of internal or customer data | The tool admin of that tool | median under 4 working hours |
| 3 High | Admin, any key-creating scope, production write, customer or payment data with write, broad org scope | Tool admin, then one security person | median under 1 working day |
| Emergency | See emergency_path | Self-serve, reviewed after | instant |

## Roles
| Role | Decides | Sees | Load per month (40 keys, split 50/35/15) |
|---|---|---|---|
| Requester | Purpose, scope, duration, owner and fallback owner | Status, ETA, decline reason, next step | 40 requests |
| Manager | Nothing in the path. Gets an FYI. Is the default fallback owner. | FYIs, their team's keys | 1 to 2 FYIs each |
| Tool admin | Tier 2 and first step of Tier 3. Can approve as asked, approve narrower, or decline. | Request with plain-language scope, duplicates, requester history | about 20 across all admins |
| Security (3) | Second step of Tier 3, reviews every emergency grant, owns tier rules | Inventory, all decisions, rubber-stamp signals | about 6 Tier 3 plus emergencies |
| IT | No decision. Runs the tooling and the leaver feed from HR. | Process health | none |

## Why tool admins
They create keys today with no review, so they are the bypass path. Making them the decider turns the bypass into the gate. They also know what a scope can reach, which a manager does not.

## Personal keys
Personal tokens an engineer makes in 2 minutes are out of scope for v1. Assumption: tools that support an org-level token approval policy (for example GitHub fine-grained token approval) get it turned on in v2. Bypass rate tracks the gap.
