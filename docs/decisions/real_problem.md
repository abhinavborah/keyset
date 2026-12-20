---
type: Decision
title: Real problem behind the request rule
description: Why the CTO's request rule exists, and the metric that tracks the real problem.
tags: [decision, problem]
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-20T21:54:07Z }
---

# Real problem behind the request rule

Decided by the orchestrator from the wave 1 critic review, 2026-12-21. Open to user change.

## Decision
The real problem is not a missing approval step. It is that nobody can say, for a given key, who owns it, why it exists and what it can reach. The leaked-key incident took 3 days because that answer did not exist anywhere. Approval is only the moment where we can capture the answer cheaply.

## Consequences
- The request form exists to record owner, purpose and reach. Approval is a side effect, sized by risk.
- The Problem section of the brief uses numbers from Table A only (mock data), not industry ratios. At most one industry line, kept for the call.
- One headline metric tracks this directly: time to answer "who owns this key and what can it reach" in a monthly drill on 5 random live keys. Target under 15 minutes, against 3 days today.
- Plain words in the brief. Oleria terms (NHI, blast radius) only on the call.
