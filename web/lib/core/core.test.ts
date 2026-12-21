import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import type { Action, AppState, RequestDraft } from "../types.ts"
import { catalog, splitScopes } from "./catalog.ts"
import { adminsOf, seed } from "./data.ts"
import { reduce } from "./reducer.ts"
import { dupMatches, ownUnused, preview, tierOf } from "./rules.ts"
import { ago, declineReasons, messagesFor, presets, seedState, waitingOn } from "./state.ts"

const run = (s: AppState, ...list: Action[]) => list.reduce(reduce, s)
const viewAs = (s: AppState, person: string) => reduce(s, { type: "view_as", person })
const preset = (id: string) => presets.find((p) => p.id === id)!.draft
const req = (s: AppState, id: string) => s.requests.find((r) => r.id === id)!
const row = (id: string) => seed.table_b.find((r) => r.request_id === id)!
const deepFreeze = <T,>(o: T): T => {
  if (o && typeof o === "object") {
    Object.freeze(o)
    Object.values(o).forEach(deepFreeze)
  }
  return o
}
/** Submit a preset as its requester. */
const submit = (id: string, s = seedState()) => run(viewAs(s, preset(id).requester), { type: "submit", draft: preset(id) })

test("seed.json equals data/kestrel_data.json", () => {
  const data = JSON.parse(readFileSync(new URL("../../../data/kestrel_data.json", import.meta.url), "utf8"))
  assert.deepEqual(seed, data)
})

test("tier equals the data for all 32 keys and 4 requests", () => {
  for (const k of seed.table_a) {
    const t = tierOf({ scopes: splitScopes(k.scopes), accessLevel: k.access_level, sensitivity: k.data_sensitivity, orgWide: k.org_wide === "yes" })
    assert.equal(t, k.tier, k.key_id)
  }
  for (const r of seed.table_b) {
    const t = tierOf({ scopes: splitScopes(r.scopes_requested), accessLevel: r.access_level, sensitivity: r.data_sensitivity, orgWide: r.org_wide === "yes", emergency: r.urgency === "emergency" })
    assert.equal(t, r.tier, r.request_id)
  }
})

test("the catalog covers every scope in the data", () => {
  const known = new Set(catalog.flatMap((c) => c.scopes))
  const all = [...seed.table_a.map((k) => k.scopes), ...seed.table_b.map((r) => r.scopes_requested)].flatMap(splitScopes)
  assert.deepEqual([...new Set(all)].filter((t) => !known.has(t)), [])
})

test("seed state: 32 keys, no requests, claims sent for every key with no owner", () => {
  const s = seedState()
  assert.equal(s.keys.length, 32)
  assert.equal(s.requests.length, 0)
  assert.equal(s.viewer, "Lucas Ferreira")
  assert.equal(s.now, "2026-12-21T09:00:00")
  const noOwner = s.keys.filter((k) => !k.owner)
  assert.equal(noOwner.length, 15)
  assert.ok(noOwner.every((k) => k.claim === "waiting" && k.claimWith))
  assert.equal(s.messages.flatMap((m) => m.keyIds ?? []).length, 15)
  assert.equal(ago(s, "2026-12-20"), "yesterday")
})

test("duplicate check and own unused key match the data", () => {
  const s = seedState()
  for (const p of presets) {
    const r = row(p.id)
    const scopes = p.draft.actionIds.flatMap((id) => catalog.find((c) => c.id === id)!.scopes)
    assert.deepEqual(dupMatches(s.keys, p.draft.tool, p.draft.target, scopes).map((k) => k.id), r.matched_existing_key ? r.matched_existing_key.split(";") : [], p.id)
  }
  assert.deepEqual(ownUnused(s, "Nikhil Bhatt", "Salesforce").map((k) => k.id), ["K-007"])
})

test("preview: tier, deciders, errors, emergency needs an incident link", () => {
  const s = seedState()
  const p2 = preview(s, preset("R-002"))
  assert.equal(p2.tier, "3")
  assert.equal(p2.decider, row("R-002").decider)
  assert.equal(p2.thenSecurity, row("R-002").second_decider)
  assert.equal(p2.backup, "Tobias Weber")
  assert.ok(p2.tierReason.endsWith("."))
  assert.equal(preview(s, preset("R-001")).decider, "Auto-approve")
  assert.equal(preview(s, { ...preset("R-004"), incidentLink: "" }).errors.incidentLink !== undefined, true)
  assert.equal(preview(s, preset("R-003")).errors.newKeyReason !== undefined, true)
  assert.equal(preview(s, { ...preset("R-001"), actionIds: [] }).tier, null)
  // A tool admin never decides their own request.
  const own: RequestDraft = { ...preset("R-002"), requester: "Daniel Okafor", fallbackOwner: "Meera Iyer" }
  assert.equal(preview(s, own).decider, "Tobias Weber")
})

test("R-001 ends ready at once with a new key", () => {
  const s = submit("R-001")
  const r = req(s, "R-001")
  assert.equal(r.tier, row("R-001").tier)
  assert.equal(r.status, "ready")
  assert.equal(r.relatedKey, row("R-001").related_key)
  const key = s.keys.find((k) => k.id === r.issuedKeyId)!
  assert.equal(key.id, "K-033")
  assert.deepEqual([key.owner, key.fallbackOwner, key.purpose], ["Nikhil Bhatt", "Hannah Fischer", row("R-001").purpose])
  assert.equal(key.expiresAt, "2027-03-21T09:00:00")
  assert.ok(messagesFor(s, "Nikhil Bhatt").some((m) => m.kind === "outcome"))
})

test("R-002 goes tool admin, security, and ends narrower", () => {
  let s = submit("R-002")
  const b = row("R-002")
  assert.equal(req(s, "R-002").tier, b.tier)
  assert.equal(req(s, "R-002").waitingOn, b.decider)
  assert.equal(waitingOn(viewAs(s, b.decider), b.decider).requests.length, 1)
  s = run(viewAs(s, b.decider), { type: "approve", requestId: "R-002", grant: "narrower" })
  assert.equal(req(s, "R-002").status, "with_security")
  assert.equal(req(s, "R-002").waitingOn, b.second_decider)
  s = run(viewAs(s, b.second_decider), { type: "approve", requestId: "R-002", grant: "narrower" })
  const r = req(s, "R-002")
  assert.equal(r.status, "ready")
  assert.match(r.granted!.scopes, /6 named repos/)
  assert.ok(b.suggested_narrower_scope.includes(r.granted!.duration))
  assert.ok(!r.granted!.scopes.includes("admin:org"))
  const key = s.keys.find((k) => k.id === r.issuedKeyId)!
  assert.deepEqual([key.owner, key.orgWide], ["Lucas Ferreira", false])
  assert.equal(key.expiresAt, "2027-01-04T09:00:00")
})

test("R-003 reuse: accept gives no new key, refuse goes to the tool admin", () => {
  let s = submit("R-003")
  assert.equal(s.requests.length, 0, "a duplicate needs a reason to submit a new key")
  const ask = run(viewAs(seedState(), "Amara Nwosu"), { type: "ask_owner_to_reuse", draft: preset("R-003") })
  assert.equal(req(ask, "R-003").waitingOn, "Arjun Mehta")
  assert.deepEqual(req(ask, "R-003").duplicateOf, ["K-002", "K-004"])
  s = run(viewAs(ask, "Arjun Mehta"), { type: "owner_reply", requestId: "R-003", accept: true })
  assert.equal(req(s, "R-003").status, "reused")
  assert.equal(s.keys.length, 32)
  s = run(viewAs(ask, "Arjun Mehta"), { type: "owner_reply", requestId: "R-003", accept: false })
  assert.equal(req(s, "R-003").status, "with_tool_admin")
  assert.equal(req(s, "R-003").waitingOn, "Daniel Okafor")
  assert.deepEqual(req(s, "R-003").duplicateOf, ["K-002", "K-004"])
  // With a reason, a new key can be asked for directly, flagged as a duplicate.
  const direct = run(viewAs(seedState(), "Amara Nwosu"), { type: "submit", draft: { ...preset("R-003"), newKeyReason: "Different bot owner" } })
  assert.equal(req(direct, "R-003").status, "with_tool_admin")
  assert.equal(req(direct, "R-003").duplicateOf.length, 2)
})

test("R-004 emergency: key at once, expires, review waits until an owner is set", () => {
  let s = submit("R-004")
  const r = req(s, "R-004")
  assert.equal(r.tier, "Emergency")
  assert.equal(r.status, "emergency_live")
  assert.equal(r.relatedKey, "K-027")
  assert.equal(r.security, row("R-004").second_decider)
  assert.equal(s.keys.find((k) => k.id === r.issuedKeyId)!.expiresAt, "2026-12-21T13:00:00")
  assert.ok(messagesFor(s, "#security-review").length > 0)
  assert.ok(adminsOf("Stripe").every((a) => messagesFor(s, a).some((m) => m.kind === "emergency_notice")))
  s = run(s, { type: "advance", to: "next_working_day" })
  assert.equal(s.now, "2026-12-22T09:00:00")
  assert.equal(req(s, "R-004").status, "emergency_ended")
  assert.equal(s.keys.find((k) => k.id === r.issuedKeyId)!.status, "expired")
  s = viewAs(s, "Marcus Reid")
  assert.equal(waitingOn(s, "Marcus Reid").reviews.length, 1)
  assert.equal(run(s, { type: "mark_reviewed", requestId: "R-004" }), s, "no owner on K-027 yet")
  s = run(s, { type: "set_owner", keyId: "K-027", owner: "Rafael Costa" }, { type: "mark_reviewed", requestId: "R-004" })
  assert.equal(req(s, "R-004").status, "reviewed")
})

test("emergency with admin scope waits for the on-call tool admin", () => {
  const draft: RequestDraft = { ...preset("R-004"), actionIds: ["github-org-admin"], tool: "GitHub", target: "org", requester: "Lucas Ferreira", fallbackOwner: "Pooja Sharma" }
  let s = run(viewAs(seedState(), "Lucas Ferreira"), { type: "submit", draft })
  assert.equal(req(s, "R-004").status, "with_oncall_admin")
  assert.equal(s.keys.length, 32)
  s = run(viewAs(s, "Daniel Okafor"), { type: "approve", requestId: "R-004", grant: "asked" })
  assert.equal(req(s, "R-004").status, "emergency_live")
  assert.equal(s.keys.length, 33)
})

test("refusals return the same state", () => {
  const waiting = submit("R-002")
  const same = (s: AppState, a: Action) => assert.equal(reduce(s, a), s, a.type)
  const approve: Action = { type: "approve", requestId: "R-002", grant: "narrower" }
  same(waiting, approve) // viewer is Lucas, not the decider
  same(viewAs(waiting, "Tobias Weber"), approve) // the backup is not waiting yet
  same(viewAs(waiting, "Aisha Khan"), approve) // security has not got it yet
  same(viewAs(waiting, "Daniel Okafor"), { type: "decline", requestId: "R-002", reason: " ", nextStep: "x" })
  // Nobody decides their own request, even if forced into waitingOn.
  const own = { ...waiting, requests: [{ ...req(waiting, "R-002"), waitingOn: "Lucas Ferreira" }] }
  same(own, approve)
  // No narrower grant to approve on a plain request.
  const t2 = viewAs(run(viewAs(seedState(), "Amara Nwosu"), { type: "submit", draft: { ...preset("R-003"), newKeyReason: "x" } }), "Daniel Okafor")
  same(t2, { type: "approve", requestId: "R-003", grant: "narrower" })
  same(seedState(), { type: "view_as", person: "Nobody" })
})

test("security approves the same or less, wider goes back to the tool admin", () => {
  let s = submit("R-002")
  s = run(viewAs(s, "Daniel Okafor"), { type: "approve", requestId: "R-002", grant: "narrower" })
  const back = run(viewAs(s, "Aisha Khan"), { type: "approve", requestId: "R-002", grant: "asked" })
  assert.equal(req(back, "R-002").status, "with_tool_admin")
  assert.equal(req(back, "R-002").waitingOn, "Daniel Okafor")
  assert.equal(back.keys.length, 32)
  // Tool admin approved as asked: security may take either.
  const wide = run(viewAs(submit("R-002"), "Daniel Okafor"), { type: "approve", requestId: "R-002", grant: "asked" }, { type: "view_as", person: "Aisha Khan" }, { type: "approve", requestId: "R-002", grant: "asked" })
  assert.equal(req(wide, "R-002").status, "ready")
  assert.equal(req(wide, "R-002").granted, req(wide, "R-002").asked)
})

test("decline records the reason and tells the requester", () => {
  const s = submit("R-002")
  const [first] = declineReasons(s, req(s, "R-002"))
  const d = run(viewAs(s, "Daniel Okafor"), { type: "decline", requestId: "R-002", reason: first.reason, nextStep: first.nextStep })
  assert.equal(req(d, "R-002").status, "declined")
  assert.ok(messagesFor(d, "Lucas Ferreira").some((m) => m.text.includes(first.reason)))
})

test("target passed moves requests to the backup, then security", () => {
  let s = submit("R-002")
  s = run(s, { type: "advance", to: "target_passed" })
  assert.equal(req(s, "R-002").waitingOn, "Tobias Weber")
  s = run(s, { type: "advance", to: "target_passed" })
  assert.equal(req(s, "R-002").waitingOn, "Aisha Khan")
  s = run(s, { type: "advance", to: "target_passed" })
  assert.equal(req(s, "R-002").waitingOn, "Aisha Khan", "nothing left to move to")
  // A key owner who does not answer sends it to the tool admin.
  const ask = run(viewAs(seedState(), "Amara Nwosu"), { type: "ask_owner_to_reuse", draft: preset("R-003") }, { type: "advance", to: "target_passed" })
  assert.equal(req(ask, "R-003").status, "with_tool_admin")
  assert.equal(req(ask, "R-003").waitingOn, "Daniel Okafor")
})

test("next working day skips the weekend and ends 4 hour keys", () => {
  const fri = { ...seedState(), now: "2026-12-25T09:00:00" }
  assert.equal(reduce(fri, { type: "advance", to: "next_working_day" }).now, "2026-12-28T09:00:00")
  const s = run(submit("R-004"), { type: "advance", to: "target_passed" })
  assert.equal(req(s, "R-004").status, "emergency_live", "2 hours in, key still live")
  assert.equal(run(s, { type: "advance", to: "next_working_day" }).requests[0].status, "emergency_ended")
})

test("claims: keep needs purpose and expiry, not mine goes up, used keys are not paused", () => {
  const s = seedState()
  const k4 = s.keys.find((k) => k.id === "K-004")! // Ravi Menon created it, no owner, used 3 days ago
  assert.equal(k4.claimWith, "Ravi Menon")
  const ravi = viewAs(s, "Ravi Menon")
  assert.equal(reduce(ravi, { type: "claim_keep", keyId: "K-004", purpose: " ", expiresInDays: 90 }), ravi)
  assert.equal(reduce(viewAs(s, "Lucas Ferreira"), { type: "claim_keep", keyId: "K-004", purpose: "x", expiresInDays: 90 }).keys, s.keys)
  const kept = reduce(ravi, { type: "claim_keep", keyId: "K-004", purpose: "Deploy alerts", expiresInDays: 30 })
  const k = kept.keys.find((x) => x.id === "K-004")!
  assert.deepEqual([k.owner, k.claim, k.purpose, k.expiresAt], ["Ravi Menon", "kept", "Deploy alerts", "2027-01-20T09:00:00"])
  // Not mine goes to the tool admin, then to security when the tool admin says it.
  const nm = reduce(ravi, { type: "claim_not_mine", keyId: "K-004" })
  assert.deepEqual([nm.keys.find((x) => x.id === "K-004")!.claimWith, nm.keys.find((x) => x.id === "K-004")!.claim], ["Daniel Okafor", "escalated"])
  const up = run(viewAs(nm, "Daniel Okafor"), { type: "claim_not_mine", keyId: "K-004" })
  assert.equal(up.keys.find((x) => x.id === "K-004")!.claimWith, "Aisha Khan")
  // K-004 was used 3 days ago and K-020 has a dependency: neither is paused without an owner.
  assert.equal(reduce(viewAs(s, "Ravi Menon"), { type: "turn_off_key", keyId: "K-004" }).keys, s.keys)
  assert.equal(reduce(viewAs(s, "Arjun Mehta"), { type: "turn_off_key", keyId: "K-020" }).keys, s.keys)
  // K-023 is old and unowned: it is paused, and can be turned back on.
  const paused = reduce(viewAs(s, "Arjun Mehta"), { type: "turn_off_key", keyId: "K-023" })
  assert.equal(paused.keys.find((x) => x.id === "K-023")!.status, "paused")
  assert.match(paused.keys.find((x) => x.id === "K-023")!.history.at(-1)!.text, /14 days/)
  assert.equal(reduce(paused, { type: "turn_on_key", keyId: "K-023" }).keys.find((x) => x.id === "K-023")!.status, "active")
  assert.equal(reduce(s, { type: "turn_on_key", keyId: "K-001" }), s, "only a paused key")
  // A key with an owner is turned off, not paused.
  assert.equal(reduce(viewAs(s, "Arjun Mehta"), { type: "turn_off_key", keyId: "K-001" }).keys.find((x) => x.id === "K-001")!.status, "off")
})

test("turning off a live emergency key ends it and waits for review", () => {
  const s = run(submit("R-004"), { type: "turn_off_key", keyId: "K-033" })
  assert.equal(req(s, "R-004").status, "emergency_ended")
  assert.equal(s.keys.find((k) => k.id === "K-033")!.status, "off")
})

test("the reducer does not mutate its input", () => {
  const actions: Action[] = [
    { type: "view_as", person: "Daniel Okafor" },
    { type: "set_draft", draft: preset("R-001") },
    { type: "submit", draft: preset("R-001") },
    { type: "submit", draft: preset("R-002") },
    { type: "ask_owner_to_reuse", draft: preset("R-003") },
    { type: "submit", draft: preset("R-004") },
    { type: "approve", requestId: "R-002", grant: "narrower" },
    { type: "decline", requestId: "R-002", reason: "x", nextStep: "y" },
    { type: "owner_reply", requestId: "R-003", accept: true },
    { type: "turn_off_key", keyId: "K-023" },
    { type: "turn_on_key", keyId: "K-023" },
    { type: "set_owner", keyId: "K-027", owner: "Rafael Costa" },
    { type: "claim_keep", keyId: "K-004", purpose: "x", expiresInDays: 90 },
    { type: "claim_not_mine", keyId: "K-004" },
    { type: "mark_reviewed", requestId: "R-004" },
    { type: "advance", to: "target_passed" },
    { type: "advance", to: "next_working_day" },
    { type: "reset" },
  ]
  let s = deepFreeze(seedState())
  for (const p of ["Nikhil Bhatt", "Lucas Ferreira", "Amara Nwosu", "Kavya Nair"]) s = deepFreeze(run(viewAs(s, p), { type: "submit", draft: preset(p === "Nikhil Bhatt" ? "R-001" : p === "Lucas Ferreira" ? "R-002" : p === "Kavya Nair" ? "R-004" : "R-003") }))
  for (const person of ["Daniel Okafor", "Aisha Khan", "Arjun Mehta", "Ravi Menon", "Marcus Reid", "Amara Nwosu"]) {
    const v = deepFreeze(viewAs(s, person))
    for (const a of actions) assert.doesNotThrow(() => reduce(v, a), a.type)
    const a2 = deepFreeze(run(v, { type: "ask_owner_to_reuse", draft: preset("R-003") }))
    assert.doesNotThrow(() => reduce(a2, { type: "owner_reply", requestId: "R-003", accept: false }))
  }
})
