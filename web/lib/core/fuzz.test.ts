import assert from "node:assert/strict"
import test from "node:test"
import type { Action, AppState, RequestDraft } from "../types.ts"
import { catalog } from "./catalog.ts"
import { peopleRows } from "./data.ts"
import { reduce } from "./reducer.ts"
import { presets, seedState } from "./state.ts"

const WAITING = ["with_tool_admin", "with_security", "with_key_owner", "with_oncall_admin", "emergency_ended"]
const active = new Set(peopleRows.filter((p) => p.status === "active").map((p) => p.name))

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

test("random actions keep the rules (6000 actions, fixed seed)", () => {
  const started = Date.now()
  const rand = rng(20261221)
  const pick = <T,>(a: T[]): T => a[Math.floor(rand() * a.length)]
  const names = peopleRows.map((p) => p.name)
  const durations = ["7 days", "14 days", "30 days", "60 days", "90 days", "3650 days", "2 weeks"]
  let s: AppState = seedState()
  const stepsBy = new Map<string, Map<string, string>>() // request id, person, the status they decided in
  let accepted = 0

  const draftFor = (viewer: string): RequestDraft => {
    const base = { ...pick(presets).draft, requester: rand() < 0.85 ? viewer : pick(names) }
    const tool = rand() < 0.5 ? base.tool : pick([...new Set(catalog.map((c) => c.tool))])
    const actions = catalog.filter((c) => c.tool === tool)
    const actionIds = [pick(actions).id, ...(rand() < 0.3 ? [pick(actions).id] : [])]
    return { ...base, tool, actionIds, duration: pick(durations), productionDown: rand() < 0.2, incidentLink: rand() < 0.8 ? "INC-1" : "", newKeyReason: rand() < 0.5 ? "other bot" : "", fallbackOwner: pick(names), presetId: undefined }
  }
  const actionFor = (): Action => {
    const key = pick(s.keys).id
    const reqId = s.requests.length ? pick(s.requests).id : "R-001"
    switch (Math.floor(rand() * 16)) {
      case 0: case 1: return { type: "submit", draft: draftFor(s.viewer) }
      case 2: return { type: "ask_owner_to_reuse", draft: draftFor(s.viewer) }
      case 3: return { type: "owner_reply", requestId: reqId, accept: rand() < 0.5 }
      case 4: case 5: return { type: "approve", requestId: reqId, grant: pick(["asked", "narrower"] as const) }
      case 6: return { type: "decline", requestId: reqId, reason: "Too broad.", nextStep: rand() < 0.9 ? "Ask again." : "" }
      case 7: return { type: "turn_off_key", keyId: key }
      case 8: return { type: "turn_on_key", keyId: key }
      case 9: return { type: "set_owner", keyId: key, owner: pick(names) }
      case 10: return { type: "claim_keep", keyId: key, purpose: "Needed", expiresInDays: pick([30, 90] as const) }
      case 11: return { type: "claim_not_mine", keyId: key }
      case 12: return { type: "mark_reviewed", requestId: reqId }
      case 13: return { type: "advance", to: pick(["target_passed", "next_working_day"] as const) }
      case 14: return { type: "set_draft", draft: rand() < 0.5 ? draftFor(s.viewer) : null }
      default: return { type: "view_as", person: pick(names) }
    }
  }

  for (let i = 0; i < 6000; i++) {
    const a = actionFor()
    const before = s
    s = reduce(s, a)
    if (s !== before) accepted++
    if (s === before) continue
    if (a.type === "approve" || a.type === "decline") {
      const r = before.requests.find((x) => x.id === a.requestId)!
      assert.notEqual(before.viewer, r.requester, "self approval")
      const m = stepsBy.get(r.id) ?? new Map<string, string>()
      const prev = m.get(before.viewer)
      assert.ok(prev === undefined || prev === r.status, `${before.viewer} decided two steps of ${r.id}`)
      m.set(before.viewer, r.status)
      stepsBy.set(r.id, m)
    }
    for (const r of s.requests) {
      if (WAITING.includes(r.status)) {
        assert.ok(r.waitingOn, `${r.id} waits on nobody`)
        assert.ok(active.has(r.waitingOn), `${r.id} waits on ${r.waitingOn}, who left`)
        assert.notEqual(r.waitingOn, r.requester, `${r.id} waits on its requester`)
      }
      // Rule: a Tier 1 request with a live duplicate is never issued without a person deciding.
      if (r.tier === "1" && r.duplicateOf.length > 0 && r.issuedKeyId) assert.ok(r.decidedBy.length > 0, `${r.id} issued with no decider`)
      if (r.tier.startsWith("Emergency") && r.issuedKeyId) assert.ok(r.reviewDueAt, `${r.id} has no review date`)
      if (r.movedFrom) assert.notEqual(r.movedFrom, r.waitingOn, `${r.id} moved to the same person`)
      if (r.issuedKeyId && r.tier.startsWith("Emergency")) {
        const k = s.keys.find((x) => x.id === r.issuedKeyId)!
        const issued = Date.parse(`${k.history[0].at}Z`)
        assert.ok(Date.parse(`${k.expiresAt}Z`) - issued <= 4 * 36e5, `${k.id} lives over 4 hours`)
      }
    }
    for (const k of s.keys.slice(32)) assert.ok(k.owner && k.expiresAt, `${k.id} has no owner or expiry`)
  }
  assert.ok(accepted > 800, `only ${accepted} accepted`)
  assert.ok(Date.now() - started < 10000, "under 10 seconds")
})
