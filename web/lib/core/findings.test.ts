import assert from "node:assert/strict"
import test from "node:test"
import type { Action, AppState, RequestDraft } from "../types.ts"
import { catalog, scopeText, verbPhrase } from "./catalog.ts"
import { canDo, deadline, reduce } from "./reducer.ts"
import { durationsFor, preview } from "./rules.ts"
import { STATE_VERSION, ago, loadState, messagesFor, presets, saveState, seedState } from "./state.ts"

const run = (s: AppState, ...list: Action[]) => list.reduce(reduce, s)
const as = (s: AppState, person: string) => reduce(s, { type: "view_as", person })
const preset = (id: string) => presets.find((p) => p.id === id)!.draft
const req = (s: AppState, id: string) => s.requests.find((r) => r.id === id)!
const key = (s: AppState, id: string) => s.keys.find((k) => k.id === id)!
const submit = (id: string, s = seedState(), draft: RequestDraft = preset(id)) => run(as(s, draft.requester), { type: "submit", draft })
const N: Action = { type: "advance", to: "next_working_day" }
const T: Action = { type: "advance", to: "target_passed" }
const approve = (id: string, grant: "asked" | "narrower" = "asked"): Action => ({ type: "approve", requestId: id, grant })

test("H1: an emergency key ends 4 hours after issue, on every path", () => {
  const draft = { ...preset("R-002"), productionDown: true, incidentLink: "INC-9" }
  let s = submit("R-002", seedState(), draft)
  assert.equal(req(s, "R-002").tier, "Emergency plus admin approval")
  assert.equal(req(s, "R-002").narrower, null)
  s = run(as(s, "Daniel Okafor"), approve("R-002", "narrower"), approve("R-002"))
  assert.equal(key(s, "K-033").expiresAt, "2026-12-21T13:00:00")
  assert.equal(req(s, "R-002").expiresAt, "2026-12-21T13:00:00")
})

test("H2: nobody decides two steps of one request", () => {
  let s = submit("R-002")
  s = run(s, T, T)
  assert.equal(req(s, "R-002").waitingOn, "Aisha Khan")
  s = run(as(s, "Aisha Khan"), approve("R-002"))
  assert.equal(req(s, "R-002").status, "with_security")
  assert.notEqual(req(s, "R-002").waitingOn, "Aisha Khan")
  for (let i = 0; i < 3; i++) {
    s = run(s, T)
    assert.notEqual(req(s, "R-002").waitingOn, "Aisha Khan")
  }
  assert.equal(canDo(as(s, "Aisha Khan"), approve("R-002")).ok, false)
})

test("H5: submit needs draft.requester to be the viewer, view_as drops a foreign draft", () => {
  const s = as(seedState(), "Daniel Okafor")
  const draft = { ...preset("R-003"), newKeyReason: "x" }
  assert.equal(reduce(s, { type: "submit", draft }), s)
  assert.equal(reduce(s, { type: "ask_owner_to_reuse", draft: preset("R-003") }), s)
  const withDraft = run(as(seedState(), "Nikhil Bhatt"), { type: "set_draft", draft: preset("R-001") })
  assert.equal(as(withDraft, "Lucas Ferreira").draft, null)
  assert.notEqual(as(withDraft, "Nikhil Bhatt").draft, null)
})

test("H6: a requester cannot pick a lower tier by naming a private repo", () => {
  assert.ok(!catalog.some((c) => c.id === "github-docs-read"))
  const p = preview(seedState(), { ...preset("R-001"), tool: "GitHub", actionIds: ["github-contents-read"], target: "payments/core private repo", duration: "90 days" })
  assert.equal(p.tier, "2")
})

test("H7: canDo gives ok or a reason, and agrees with reduce", () => {
  const s = submit("R-002")
  const ok = canDo(as(s, "Daniel Okafor"), approve("R-002", "narrower"))
  assert.deepEqual(ok, { ok: true })
  const no = canDo(s, approve("R-002", "narrower"))
  assert.equal(no.ok, false)
  assert.ok(!no.ok && no.reason.length > 10 && no.reason.endsWith("."))
  const acts: Action[] = [approve("R-002"), { type: "turn_off_key", keyId: "K-001" }, { type: "mark_reviewed", requestId: "R-002" }, { type: "turn_on_key", keyId: "K-001" }]
  for (const person of ["Daniel Okafor", "Lucas Ferreira", "Arjun Mehta"]) {
    {
      const v = as(s, person)
      for (const a of acts) assert.equal(canDo(v, a).ok, reduce(v, a) !== v, a.type)
    }
  }
})

test("M1: the real decider is stored and gets a wider ask back", () => {
  let s = submit("R-002")
  s = run(s, T)
  s = run(as(s, "Tobias Weber"), approve("R-002", "narrower"))
  assert.equal(req(s, "R-002").toolAdmin, "Tobias Weber")
  s = run(as(s, req(s, "R-002").waitingOn), approve("R-002"))
  assert.equal(req(s, "R-002").waitingOn, "Tobias Weber")
})

test("M2 and M4: turn off of an ownerless key pauses 14 days, closes the claim, and is refused twice", () => {
  let s = run(as(seedState(), "Arjun Mehta"), { type: "turn_off_key", keyId: "K-023" })
  assert.deepEqual([key(s, "K-023").status, key(s, "K-023").claim, key(s, "K-023").claimWith], ["paused", "turned_off", ""])
  const again = canDo(s, { type: "turn_off_key", keyId: "K-023" })
  assert.equal(again.ok, false)
  for (let i = 0; i < 8; i++) s = run(s, N)
  assert.equal(key(s, "K-023").status, "paused", "10 days in")
  for (let i = 0; i < 4; i++) s = run(s, N)
  assert.equal(key(s, "K-023").status, "off", "more than 14 days in")
  const back = run(as(run(as(seedState(), "Arjun Mehta"), { type: "turn_off_key", keyId: "K-023" }), "Arjun Mehta"), { type: "turn_on_key", keyId: "K-023" })
  assert.deepEqual([key(back, "K-023").status, key(back, "K-023").claim], ["active", "waiting"])
  assert.ok(key(back, "K-023").claimWith)
})

test("M4: keep is refused on an off key", () => {
  const s0 = seedState()
  const k = s0.keys.find((x) => x.claim === "waiting" && x.claimWith && !x.dependsOn)!
  const off = run(as(s0, "Priya Raman"), { type: "turn_off_key", keyId: k.id })
  assert.equal(canDo(as(off, k.claimWith), { type: "claim_keep", keyId: k.id, purpose: "x", expiresInDays: 90 }).ok, false)
})

test("M3: an emergency review is not stuck when the related key goes off", () => {
  const draft: RequestDraft = { ...preset("R-001"), tool: "Datadog", actionIds: ["datadog-synthetics-read"], target: "checkout", productionDown: true, incidentLink: "INC-5", requester: "Nikhil Bhatt", fallbackOwner: "Hannah Fischer" }
  let s = submit("R-001", seedState(), draft)
  const rel = req(s, "R-001").relatedKey
  assert.ok(rel, "related key found")
  s = run(as(s, "Arjun Mehta"), { type: "turn_off_key", keyId: rel })
  for (let i = 0; i < 14; i++) s = run(s, N)
  assert.equal(key(s, rel).status, "off")
  assert.equal(req(s, "R-001").status, "emergency_ended")
  s = run(as(s, req(s, "R-001").waitingOn), { type: "mark_reviewed", requestId: "R-001" })
  assert.equal(req(s, "R-001").status, "reviewed")
})

test("M5: set_owner moves an open claim and tells the new owner", () => {
  const s = run(as(seedState(), "Nikhil Bhatt"), { type: "set_owner", keyId: "K-007", owner: "Meera Iyer" })
  assert.deepEqual([key(s, "K-007").claim, key(s, "K-007").claimWith, key(s, "K-007").owner], ["waiting", "Meera Iyer", "Meera Iyer"])
  assert.ok(messagesFor(s, "Meera Iyer").some((m) => m.kind === "claim" && m.keyIds?.includes("K-007")))
})

test("M6: reuse needs a live key the viewer owns, and goes to the tool admin when the key goes off", () => {
  const ask = run(as(seedState(), "Amara Nwosu"), { type: "ask_owner_to_reuse", draft: preset("R-003") })
  const off = run(as(ask, "Arjun Mehta"), { type: "turn_off_key", keyId: "K-002" })
  assert.equal(req(off, "R-003").status, "with_tool_admin")
  assert.equal(req(off, "R-003").waitingOn, "Daniel Okafor")
  const moved = run(as(ask, "Arjun Mehta"), { type: "set_owner", keyId: "K-002", owner: "Li Wei" })
  assert.notEqual(req(moved, "R-003").waitingOn, "Arjun Mehta")
  assert.equal(canDo(as(moved, "Arjun Mehta"), { type: "owner_reply", requestId: "R-003", accept: true }).ok, false)
})

test("M7: fixed duration choices by tier, nothing above the default, expiry equals the choice", () => {
  assert.deepEqual([durationsFor("1")[0].label, durationsFor("2")[0].label, durationsFor("3")[0].label], ["90 days", "90 days", "30 days"])
  assert.ok(durationsFor("3").every((d) => d.days <= 30))
  const s = seedState()
  const del: RequestDraft = { ...preset("R-002"), actionIds: ["github-delete-repo"], duration: "3650 days" }
  assert.ok(preview(s, del).errors.duration)
  assert.ok(preview(s, { ...preset("R-001"), duration: "6 months" }).errors.duration)
  assert.ok(preview(s, { ...preset("R-002"), duration: "90 days" }).errors.duration, "tier 3 over 30 days")
  for (const p of presets) assert.equal(preview(s, p.draft).errors.duration, undefined, p.id)
  const k = key(submit("R-001", seedState(), { ...preset("R-001"), duration: "30 days" }), "K-033")
  assert.equal(k.expiresAt, "2027-01-20T09:00:00")
  assert.equal(preview(s, preset("R-001")).durations[0].label, "90 days")
})

test("M8: target passed moves the clock to the real target, next working day escalates", () => {
  let s = submit("R-002")
  s = run(s, T)
  assert.equal(s.now, "2026-12-22T09:00:00")
  assert.equal(req(s, "R-002").waitingOn, "Tobias Weber")
  let n = submit("R-002")
  const seen: string[] = []
  for (let i = 0; i < 5; i++) {
    n = run(n, N)
    seen.push(req(n, "R-002").waitingOn)
  }
  assert.notEqual(seen[4], "Daniel Okafor")
  assert.equal(seen[0], "Tobias Weber")
  let two = run(as(seedState(), "Amara Nwosu"), { type: "submit", draft: { ...preset("R-003"), newKeyReason: "x" } })
  two = run(two, T)
  assert.equal(two.now, "2026-12-21T13:00:00", "Tier 2 target is 4 hours")
})

test("M11: key name has the request id and no person, a manager gets an FYI", () => {
  const s = submit("R-002")
  const done = run(as(s, "Daniel Okafor"), approve("R-002", "narrower"), { type: "view_as", person: "Aisha Khan" }, approve("R-002", "narrower"))
  const k = key(done, "K-033")
  assert.match(k.name, /^github-.*-R-002$/)
  assert.ok(!/lucas/i.test(k.name))
  assert.ok(messagesFor(submit("R-001"), "Hannah Fischer").some((m) => m.requestId === "R-001"))
  assert.ok(messagesFor(submit("R-004"), "Sofia Marchetti").some((m) => m.requestId === "R-004"))
})

test("M12: preview shows the related key of an emergency", () => {
  assert.equal(preview(seedState(), preset("R-004")).relatedKey, "K-027")
  assert.equal(preview(seedState(), preset("R-001")).relatedKey, "K-007")
})

test("M13: scopeText reads a docs repo as public when given the target", () => {
  assert.equal(scopeText("contents:read")[0].text, "Read code in a repo")
  const t = scopeText("contents:read", "docs-site repo")[0]
  assert.equal(t.text, "Read a public docs repo")
  assert.equal(t.risk, undefined)
})

test("ago: future, same day, past, never NaN", () => {
  const s = seedState()
  assert.equal(ago(s, "2027-03-21"), "in 90 days")
  assert.equal(ago(s, "2026-12-22"), "tomorrow")
  assert.equal(ago(s, "2026-12-21T12:00:00"), "in 3 hours")
  assert.equal(ago(s, "2026-12-21T07:00:00"), "2 hours ago")
  assert.equal(ago(s, "2026-12-21"), "today")
  assert.equal(ago(s, "2026-12-20"), "yesterday")
  assert.equal(ago(s, "median under 1 working day").includes("NaN"), false)
  assert.equal(ago(s, "").includes("NaN"), false)
})

test("L1 to L4: copy", () => {
  const admin = submit("R-002", seedState(), { ...preset("R-002"), productionDown: true, incidentLink: "INC-1" })
  assert.ok(!/Use admin scope/.test(req(admin, "R-002").asked.cannot ?? ""))
  const live = submit("R-004")
  const off = run(as(live, "Sofia Marchetti"), { type: "turn_off_key", keyId: "K-033" })
  assert.ok(messagesFor(off, "Kavya Nair").some((m) => /turned off/.test(m.text)))
  const review = run(live, N)
  const first = req(review, "R-004").waitingOn
  assert.notEqual(req(run(review, T), "R-004").waitingOn, first)
  const odd = submit("R-002", seedState(), { ...preset("R-002"), target: "main org" })
  assert.ok(!/the the/.test(req(odd, "R-002").narrower!.sentence + req(odd, "R-002").narrower!.scopes))
  const w = as(submit("R-002"), "Daniel Okafor")
  assert.equal(canDo(w, { type: "decline", requestId: "R-002", reason: "Too broad.", nextStep: "" }).ok, false)
  const d = run(w, { type: "decline", requestId: "R-002", reason: "Too broad.", nextStep: "Ask again." })
  assert.ok(messagesFor(d, "Lucas Ferreira").every((m) => !m.text.includes("..")))
})

test("grants get a short title, sentences use a verb phrase, targets say usually", () => {
  const r = req(submit("R-002"), "R-002")
  assert.equal(r.asked.title, "Admin on the whole GitHub org")
  assert.equal(r.narrower!.title, "Admin on 6 repos, for 14 days")
  const live = req(submit("R-004"), "R-004")
  for (const g of [r.asked, r.narrower!, live.asked]) assert.ok(g.title && g.title.length <= 45 && !g.title.endsWith("."), g.title)
  assert.equal(verbPhrase("Do anything in the whole GitHub org"), "do anything in the whole GitHub org")
  assert.equal(r.targetTime, "usually under 1 working day")
})

test("saved state has a version, an old one is dropped", () => {
  const s = seedState()
  assert.equal(loadState(JSON.stringify(s)), null)
  assert.equal(loadState("not json"), null)
  assert.deepEqual(loadState(saveState(s)), s)
  assert.ok(STATE_VERSION >= 1)
})

// Fix round after the final review
const DUP = (): RequestDraft => ({ ...preset("R-003"), actionIds: ["slack-channels"], newKeyReason: "A separate bot is needed" })

test("rule: a Tier 1 request with a live duplicate goes to the tool admin", () => {
  const s0 = seedState()
  assert.equal(preview(s0, preset("R-001")).decider, "Auto-approve")
  const dup = DUP()
  const p = preview(s0, dup)
  assert.ok(p.duplicates.length > 0)
  assert.equal(p.tier, "1")
  assert.notEqual(p.decider, "Auto-approve")
  assert.ok(p.backup)
  assert.equal(p.targetTime, "usually under 4 working hours")
  assert.ok(p.tierReason.includes(p.duplicates[0].id))
  const s = submit("R-003", s0, dup)
  const r = req(s, "R-003")
  assert.equal(r.status, "with_tool_admin")
  assert.equal(r.waitingOn, p.decider)
  assert.equal(r.tier, "1")
  assert.equal(deadline(r), "2026-12-21T13:00:00") // 4 hours, not 0
  // No self-approval: when the requester is the tool admin, the backup decides.
  const admin = p.decider
  const own = preview(s0, { ...dup, requester: admin })
  assert.notEqual(own.decider, admin)
  // The admin approves and the key is issued, still Tier 1.
  const done = run(as(s, admin), approve("R-003"))
  assert.equal(req(done, "R-003").status, "ready")
})

test("rule: R-001 on a fresh start is approved at once", () => {
  const r = req(submit("R-001"), "R-001")
  assert.equal(r.status, "ready")
  assert.equal(r.decidedBy.length, 0)
})

test("H6: the incident link must hold an incident id", () => {
  const s = seedState()
  const d = (incidentLink: string) => ({ ...preset("R-004"), incidentLink })
  for (const bad of ["", ".", "https://x.example/status", "INC-", "INC"]) assert.ok(preview(s, d(bad)).errors.incidentLink, bad)
  for (const ok of ["INC-2291", "inc-12", "https://x.example/incidents/Inc-77?a=1"]) assert.equal(preview(s, d(ok)).errors.incidentLink, undefined, ok)
  assert.equal(preview(s, preset("R-004")).errors.incidentLink, undefined)
})

test("M16: a new key has no last use", () => {
  const k = key(submit("R-001"), "K-033")
  assert.equal(k.lastUsedAt, "")
  assert.equal(ago(seedState(), ""), "")
})

test("M11 and M3: emergency review date, and who a request moved from", () => {
  const e = req(submit("R-004"), "R-004")
  assert.ok(e.reviewDueAt > "2026-12-21")
  assert.equal(e.movedFrom, "")
  let s = submit("R-002")
  s = run(s, T)
  assert.ok(req(s, "R-002").movedFrom)
  assert.notEqual(req(s, "R-002").movedFrom, req(s, "R-002").waitingOn)
})

test("L3: security-review hears the end of a Tier 3 request", () => {
  let s = submit("R-002")
  const r = req(s, "R-002")
  s = run(as(s, r.waitingOn), approve("R-002", "narrower"))
  s = run(as(s, req(s, "R-002").waitingOn), approve("R-002", "narrower"))
  const last = messagesFor(s, "#security-review").at(-1)!
  assert.ok(last.text.includes("approved"), last.text)
})

test("H4: the security card says what the tool admin decided", () => {
  let s = submit("R-002")
  const admin = req(s, "R-002").waitingOn
  s = run(as(s, admin), approve("R-002", "narrower"))
  const card = messagesFor(s, req(s, "R-002").waitingOn).at(-1)!
  assert.ok(card.text.includes(`${admin} (tool admin) approved the narrower grant`) && card.text.includes("You decide last"), card.text)
})

test("F6: an issued key name is cut at a word boundary", () => {
  const s = submit("R-001", seedState(), { ...preset("R-001"), purpose: "Salesforce revenue dashboard pipeline" })
  const name = key(s, "K-033").name
  assert.match(name, /^[a-z0-9]+(-[a-z0-9]+)*-R-001$/)
  assert.equal(name.includes("pipeli-"), false)
  assert.ok(name.replace("-R-001", "").split("-").every((w) => ["salesforce", "revenue", "dashboard", "pipeline", "jira"].includes(w)))
})

test("roleLabel: a tool admin shows the decision role first, others keep the job title", async () => {
  const { roleLabel } = await import("./state.ts")
  assert.equal(roleLabel("Daniel Okafor"), "Slack and GitHub tool admin")
  assert.equal(roleLabel("Nikhil Bhatt"), "Sales Analyst")
})
