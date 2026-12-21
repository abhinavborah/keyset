import assert from "node:assert/strict"
import test from "node:test"
import type { Action, AppState, RequestDraft } from "../types.ts"
import { catalog } from "./catalog.ts"
import { peopleRows } from "./data.ts"
import { reduce } from "./reducer.ts"
import { isHere } from "./lifecycle.ts"
import { presets, seedState } from "./state.ts"
import { addDays, daysBetween } from "./time.ts"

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
  // Some seed keys get an end date, so renewal, grace and handover are reached in 6000 actions.
  const ending: [string, number, string][] = [["K-001", 9, "Daniel Okafor"], ["K-006", 20, "Carlos Mendes"], ["K-013", 3, "Pooja Sharma"], ["K-029", 40, "Sofia Marchetti"], ["K-030", 15, "Oluwaseun Adeyemi"], ["K-009", 5, ""], ["K-018", 60, "Camille Dubois"], ["K-005", 12, "Zainab Ali"]]
  let s: AppState = seedState()
  s = { ...s, keys: s.keys.map((k) => { const e = ending.find((x) => x[0] === k.id); return e ? { ...k, expiresAt: addDays(s.now, e[1]), fallbackOwner: e[2], remindersSent: e[1] <= 14 ? [14] : [] } : k }) }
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
    switch (Math.floor(rand() * 24)) {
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
      case 16: case 17: case 18: return { type: "advance", to: "next_key_date" }
      case 19: { // look at an open renewal as one of the people who may answer it
        const o = s.keys.filter((k) => k.renewal)
        return o.length ? { type: "view_as", person: (rand() < 0.5 ? pick(o).renewalWith : "") || pick(o).owner } : { type: "view_as", person: pick(names) }
      }
      case 20: { const o = s.keys.filter((k) => k.renewal); return { type: "renew_key", keyId: o.length ? pick(o).id : key, reason: rand() < 0.7 ? "Still needed." : "" } }
      case 21: { const o = s.keys.filter((k) => k.renewal === "with_admin"); return { type: "refuse_renewal", keyId: o.length ? pick(o).id : key, reason: rand() < 0.8 ? "Not needed." : "" } }
      case 22: return { type: "person_left", person: rand() < 0.5 ? "Yuki Tanaka" : pick(names) }
      case 14: return { type: "set_draft", draft: rand() < 0.5 ? draftFor(s.viewer) : null }
      default: return { type: "view_as", person: pick(names) }
    }
  }

  const inUse = (st: AppState, k: AppState["keys"][number]) => (k.lastUsedAt !== "" && daysBetween(st.now, k.lastUsedAt) <= 7) || k.dependsOn !== ""
  const seen = { renewed: 0, grace: 0, handed: 0, ended: 0 }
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
    // Wave 13 rules.
    if (a.type === "renew_key") {
      const k = before.keys.find((x) => x.id === a.keyId)!
      if (k.tier === "3" && k.renewal === "with_admin") assert.ok(before.viewer !== k.owner && before.viewer !== k.renewalBy, `${k.id}: ${before.viewer} confirmed their own Tier 3 renewal`)
      if (s.keys.find((x) => x.id === a.keyId)!.expiresAt !== k.expiresAt) seen.renewed++
    }
    for (const k of s.keys) {
      if (k.status === "active") {
        assert.ok(!s.left.includes(k.owner) && !s.left.includes(k.fallbackOwner), `${k.id} stays with ${k.owner} / ${k.fallbackOwner}, who left`)
        if (k.renewal === "with_admin") {
          assert.ok(isHere(s, k.renewalWith), `${k.id} renewal waits on ${k.renewalWith}, who is not here`)
          assert.ok(k.renewalWith !== k.owner && k.renewalWith !== k.renewalBy, `${k.id} renewal waits on its own owner or asker`)
        }
        if (k.claim === "waiting" || k.claim === "escalated") assert.ok(!s.left.includes(k.claimWith), `${k.id} claim waits on ${k.claimWith}, who left`)
        if (k.graceUntil) seen.grace++
        if (k.handoverFrom) seen.handed++
      }
      const was = before.keys.find((x) => x.id === k.id)
      if (was && was.status === "active" && k.status === "expired" && !k.tier.startsWith("Emergency")) {
        seen.ended++
        assert.ok(s.messages.slice(before.messages.length).some((m) => m.to === k.owner && m.keyIds?.includes(k.id)), `${k.id} ended with no message to ${k.owner}`)
        if (inUse(s, k) && !k.renewalRefused) assert.ok(k.graceUntil, `${k.id} was in use and ended with no grace`)
      }
    }
    for (const r of s.requests) {
      if (WAITING.includes(r.status)) {
        assert.ok(r.waitingOn, `${r.id} waits on nobody`)
        assert.ok(active.has(r.waitingOn) && !s.left.includes(r.waitingOn), `${r.id} waits on ${r.waitingOn}, who left`)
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
  assert.ok(seen.renewed > 5 && seen.grace > 5 && seen.ended > 5, `too few renewal events: ${JSON.stringify(seen)}`)
  assert.ok(accepted > 800, `only ${accepted} accepted`)
  assert.ok(Date.now() - started < 10000, "under 10 seconds")
})
