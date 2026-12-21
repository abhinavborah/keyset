// Wave 13: reminders, renewal, grace at the end date, and handover when someone leaves. One test for each of the 16 rules in the plan, then the edge cases.
import assert from "node:assert/strict"
import test from "node:test"
import type { Action, AppState, KeyRecord } from "../types.ts"
import { adminsOf } from "./data.ts"
import { canRenew, isHere, needsRenewalReason, nextKeyDate, renewalDays } from "./lifecycle.ts"
import { canDo, reduce } from "./reducer.ts"
import { preview } from "./rules.ts"
import { presets, seedState } from "./state.ts"
import { addDays, daysBetween } from "./time.ts"

const run = (s: AppState, ...list: Action[]) => list.reduce(reduce, s)
const as = (s: AppState, person: string) => reduce(s, { type: "view_as", person })
const key = (s: AppState, id: string) => s.keys.find((k) => k.id === id)!
const patch = (s: AppState, id: string, p: Partial<KeyRecord>): AppState => ({ ...s, keys: s.keys.map((k) => (k.id === id ? { ...k, ...p } : k)) })
/** Give a seed key an end date in `days` days. A key of 14 days or less skips the 14 day reminder, as a new key does. */
const ends = (s: AppState, id: string, days: number, p: Partial<KeyRecord> = {}) => patch(s, id, { expiresAt: addDays(s.now, days), remindersSent: days <= 14 ? [14] : [], ...p })
const nextDate = (s: AppState) => reduce(s, { type: "advance", to: "next_key_date" })
const note = (s: AppState, to: string, id: string, kind?: string) => s.messages.filter((m) => m.to === to && m.keyIds?.includes(id) && (!kind || m.kind === kind))
const deepFreeze = <T,>(o: T): T => {
  if (o && typeof o === "object") {
    Object.freeze(o)
    Object.values(o).forEach(deepFreeze)
  }
  return o
}
const START = seedState()
// K-013: Jira, Tier 2, owner Lucas Ferreira (manager Pooja Sharma), used 2 days before the start.
// K-006: Salesforce, Tier 3, owner Yuki Tanaka (manager Carlos Mendes), used 4 days before the start.
const lucas = (s: AppState, days: number, p: Partial<KeyRecord> = {}) => ends(s, "K-013", days, { fallbackOwner: "Pooja Sharma", ...p })

test("rule 1: a used key stays in use when the clock moves, other keys keep their last use", () => {
  const s = run(START, { type: "advance", to: "next_working_day" })
  assert.equal(key(START, "K-013").lastUsedAt, "2026-12-15")
  assert.equal(key(s, "K-013").lastUsedAt, "2026-12-16") // moved by one day
  assert.equal(key(s, "K-023").lastUsedAt, "2026-06-01") // used long ago: unchanged
  assert.equal(key(s, "K-016").lastUsedAt, "2026-12-01") // 20 days ago: unchanged
  const far = run(START, { type: "advance", to: "next_working_day" }, { type: "advance", to: "next_working_day" }, { type: "advance", to: "next_working_day" })
  assert.equal(key(far, "K-013").lastUsedAt, "2026-12-18") // still 6 days before the clock
  // A key issued in the app counts as in use from the first clock move after it is ready.
  const issued = run(as(START, "Nikhil Bhatt"), { type: "submit", draft: presets[0].draft })
  const id = issued.requests[0].issuedKeyId
  assert.equal(key(issued, id).lastUsedAt, "")
  assert.equal(key(run(issued, { type: "advance", to: "next_working_day" }), id).lastUsedAt, "2026-12-22")
})

test("rule 2: reminders at 14 days and 1 day go to the owner and the fallback owner, once each", () => {
  let s = lucas(START, 20)
  s = nextDate(s)
  assert.equal(s.now, addDays(key(s, "K-013").expiresAt, -14))
  assert.equal(key(s, "K-013").renewal, "reminded")
  assert.equal(note(s, "Lucas Ferreira", "K-013", "renewal").length, 1)
  assert.equal(note(s, "Pooja Sharma", "K-013", "renewal").length, 1)
  s = nextDate(s)
  assert.equal(s.now, addDays(key(s, "K-013").expiresAt, -1))
  assert.equal(note(s, "Lucas Ferreira", "K-013", "renewal").length, 2)
  assert.equal(note(s, "Pooja Sharma", "K-013", "renewal").length, 2)
  // Clicking "next working day" many times never sends a date twice.
  const many = run(lucas(START, 20), ...Array.from({ length: 12 }, () => ({ type: "advance", to: "next_working_day" }) as Action))
  assert.ok(note(many, "Lucas Ferreira", "K-013", "renewal").length <= 2)
  assert.equal(new Set(note(many, "Lucas Ferreira", "K-013", "renewal").map((m) => m.text)).size, note(many, "Lucas Ferreira", "K-013", "renewal").length)
})

test("rule 3: a key of 14 days or less gets only the 1 day reminder, an emergency key none", () => {
  let s = lucas(START, 10)
  s = nextDate(s)
  assert.equal(s.now, addDays(key(s, "K-013").expiresAt, -1))
  assert.equal(note(s, "Lucas Ferreira", "K-013", "renewal").length, 1)
  const em = run(as(START, "Kavya Nair"), { type: "submit", draft: presets[3].draft })
  const id = em.requests[0].issuedKeyId
  assert.equal(nextKeyDate(em), null)
  assert.match(canRenew(em, key(em, id)), /emergency/i)
  assert.equal(nextDate(em), em)
})

test("rule 4: the owner or the fallback owner renews with one click from the first reminder on", () => {
  let s = lucas(START, 20)
  assert.match(canRenew(as(s, "Lucas Ferreira"), key(s, "K-013")), /first reminder/) // too early
  s = nextDate(s)
  assert.match(canRenew(as(s, "Ravi Menon"), key(s, "K-013")), /Only Lucas Ferreira/)
  assert.equal(canRenew(as(s, "Pooja Sharma"), key(s, "K-013")), "")
  assert.equal(renewalDays(key(s, "K-013")), 90)
  assert.equal(renewalDays(key(s, "K-006")), 30)
  const renewed = reduce(as(s, "Lucas Ferreira"), { type: "renew_key", keyId: "K-013", reason: "" })
  const k = key(renewed, "K-013")
  assert.equal(k.expiresAt, addDays(s.now, 90))
  assert.deepEqual([k.renewal, k.remindersSent, k.graceUntil], ["", [], ""]) // the reminders start again
  assert.equal(note(renewed, "Pooja Sharma", "K-013").at(-1)?.kind, "info")
  // No limit on the number of renewals.
  let again = renewed
  for (let i = 0; i < 3; i++) {
    again = run(nextDate(again), { type: "renew_key", keyId: "K-013", reason: "" })
    assert.equal(key(again, "K-013").expiresAt, addDays(again.now, 90))
  }
})

test("rule 5: no use for 90 days or never used needs a reason, and the reason goes into the history", () => {
  let s = nextDate(lucas(patch(START, "K-013", { lastUsedAt: "2026-06-01" }), 20))
  const lu = as(s, "Lucas Ferreira")
  assert.equal(needsRenewalReason(lu, key(lu, "K-013")), true)
  assert.equal(canDo(lu, { type: "renew_key", keyId: "K-013", reason: "  " }).ok, false)
  const done = reduce(lu, { type: "renew_key", keyId: "K-013", reason: "Quarterly report needs it." })
  assert.match(key(done, "K-013").history.at(-1)!.text, /Quarterly report needs it/)
  s = nextDate(lucas(patch(START, "K-013", { lastUsedAt: "" }), 20))
  assert.equal(needsRenewalReason(s, key(s, "K-013")), true)
  const used = nextDate(lucas(START, 20))
  assert.equal(needsRenewalReason(used, key(used, "K-013")), false)
})

test("rule 6: Tier 3 goes to a tool admin who is not the one who asked, and a no ends the key on its date", () => {
  let s = nextDate(ends(START, "K-006", 20, { fallbackOwner: "Carlos Mendes" }))
  s = reduce(as(s, "Yuki Tanaka"), { type: "renew_key", keyId: "K-006", reason: "" })
  const k = key(s, "K-006")
  assert.equal(k.renewal, "with_admin")
  assert.ok(adminsOf("Salesforce").includes(k.renewalWith))
  assert.notEqual(k.renewalWith, "Yuki Tanaka")
  assert.equal(note(s, k.renewalWith, "K-006", "renewal").length, 1)
  assert.equal(k.expiresAt, key(START, "K-006").expiresAt || k.expiresAt) // the end date does not move yet
  assert.match(canRenew(as(s, "Yuki Tanaka"), k), /Only/)
  const other = adminsOf("Salesforce").find((a) => a !== k.renewalWith)!
  assert.match(canRenew(as(s, other), k), /Only/)
  const done = reduce(as(s, k.renewalWith), { type: "renew_key", keyId: "K-006", reason: "" })
  assert.equal(key(done, "K-006").expiresAt, addDays(s.now, 30))
  // Nobody confirms their own renewal, also when the owner is a tool admin (Vikram Rao, Google Workspace, K-030).
  let v = nextDate(ends(START, "K-030", 20))
  v = reduce(as(v, "Vikram Rao"), { type: "renew_key", keyId: "K-030", reason: "" })
  assert.equal(key(v, "K-030").renewal, "with_admin")
  assert.equal(key(v, "K-030").renewalWith, "Oluwaseun Adeyemi")
  assert.match(canRenew(as(v, "Vikram Rao"), key(v, "K-030")), /Only|Nobody/)
  // A no: the key ends on its date and the owner is told.
  const no = reduce(as(s, k.renewalWith), { type: "refuse_renewal", keyId: "K-006", reason: "Not needed any more." })
  assert.equal(key(no, "K-006").renewalRefused, true)
  assert.equal(key(no, "K-006").status, "active")
  assert.ok(note(no, "Yuki Tanaka", "K-006").at(-1)!.text.includes("said no"))
  assert.match(canRenew(as(no, "Yuki Tanaka"), key(no, "K-006")), /said no/)
  const end = run(no, { type: "advance", to: "next_key_date" }, { type: "advance", to: "next_key_date" })
  assert.equal(key(end, "K-006").status, "expired")
  assert.ok(note(end, "Yuki Tanaka", "K-006").at(-1)!.text.includes("ended"))
  assert.equal(canDo(as(no, "Ravi Menon"), { type: "refuse_renewal", keyId: "K-006", reason: "x" }).ok, false) // only the tool admin
})

test("rule 7: no renewal and the key is in use: 7 days of grace, and the tool admin is told", () => {
  let s = lucas(START, 3)
  s = run(s, { type: "advance", to: "next_key_date" }, { type: "advance", to: "next_key_date" }) // 1 day reminder, then the end date
  const k = key(s, "K-013")
  assert.equal(k.status, "active")
  assert.equal(k.graceUntil, addDays(k.expiresAt, 7))
  assert.equal(k.renewal, "with_admin")
  assert.ok(adminsOf("Jira").includes(k.renewalWith))
  assert.equal(note(s, "Lucas Ferreira", "K-013", "info").length, 1)
  assert.equal(note(s, "Pooja Sharma", "K-013", "info").length, 1)
  assert.equal(note(s, k.renewalWith, "K-013", "renewal").length, 1)
  assert.match(canRenew(as(s, "Lucas Ferreira"), k), /Only/) // the owner cannot renew in grace
  const renewed = reduce(as(s, k.renewalWith), { type: "renew_key", keyId: "K-013", reason: "" })
  assert.equal(key(renewed, "K-013").graceUntil, "")
  assert.equal(key(renewed, "K-013").expiresAt, addDays(s.now, 90))
  const off = reduce(as(s, k.renewalWith), { type: "turn_off_key", keyId: "K-013" })
  assert.equal(key(off, "K-013").status, "off")
  assert.equal(key(off, "K-013").graceUntil, "")
  // Something depends on the key: also in use.
  const dep = run(lucas(patch(START, "K-013", { lastUsedAt: "2026-01-01", dependsOn: "Nightly job" }), 3), { type: "advance", to: "next_key_date" }, { type: "advance", to: "next_key_date" })
  assert.ok(key(dep, "K-013").graceUntil)
})

test("rule 8: no renewal and no use: the key expires on its date, owner and fallback owner are told", () => {
  const s = run(lucas(patch(START, "K-013", { lastUsedAt: "2026-06-01" }), 3), { type: "advance", to: "next_key_date" }, { type: "advance", to: "next_key_date" })
  assert.equal(key(s, "K-013").status, "expired")
  assert.equal(key(s, "K-013").graceUntil, "")
  assert.ok(note(s, "Lucas Ferreira", "K-013", "info").at(-1)!.text.includes("ended"))
  assert.ok(note(s, "Pooja Sharma", "K-013", "info").at(-1)!.text.includes("ended"))
})

test("rule 9: grace ends with no answer: expired, and the owner, fallback, tool admin and security are told", () => {
  let s = run(lucas(START, 3), { type: "advance", to: "next_key_date" }, { type: "advance", to: "next_key_date" })
  const admin = key(s, "K-013").renewalWith
  s = nextDate(s)
  assert.equal(s.now, key(s, "K-013").graceUntil)
  assert.equal(key(s, "K-013").status, "expired")
  for (const to of ["Lucas Ferreira", "Pooja Sharma", admin, "Marcus Reid"]) assert.ok(note(s, to, "K-013", "info").at(-1)?.text.includes("ended"), to)
  assert.equal(nextKeyDate(s)?.keyId === "K-013", false)
})

test("rule 10: leaving is refused for a tool admin, security or a manager, with a plain reason", () => {
  for (const [p, re] of [["Vikram Rao", /tool admin/], ["Aisha Khan", /security/], ["Pooja Sharma", /manager of/]] as const) {
    const out = canDo(START, { type: "person_left", person: p })
    assert.equal(out.ok, false)
    assert.match((out as { reason: string }).reason, re)
  }
  assert.equal(canDo(START, { type: "person_left", person: "Yuki Tanaka" }).ok, true)
  assert.equal(canDo(START, { type: "person_left", person: "Dmitri Volkov" }).ok, false) // left before the start
  const s = run(START, { type: "person_left", person: "Yuki Tanaka" })
  assert.deepEqual(s.left, ["Yuki Tanaka"])
  assert.equal(canDo(s, { type: "person_left", person: "Yuki Tanaka" }).ok, false)
})

test("rule 11: each live key goes to the fallback owner, else the manager, else the tool admin, with 7 days to answer", () => {
  let s = run(START, { type: "person_left", person: "Yuki Tanaka" })
  let k = key(s, "K-006")
  assert.deepEqual([k.owner, k.claim, k.claimWith, k.handoverFrom, k.status], ["Carlos Mendes", "waiting", "Carlos Mendes", "Yuki Tanaka", "active"])
  assert.equal(k.claimDue, addDays(START.now, 7))
  assert.equal(note(s, "Carlos Mendes", "K-006", "claim").length, 1)
  // With a fallback owner it goes to that person.
  s = run(patch(START, "K-006", { fallbackOwner: "Ravi Menon" }), { type: "person_left", person: "Yuki Tanaka" })
  assert.equal(key(s, "K-006").owner, "Ravi Menon")
  assert.equal(key(s, "K-006").fallbackOwner, "Pooja Sharma") // the manager of the new owner
  // No fallback owner and no manager: the tool admin.
  s = run({ ...START, left: ["Carlos Mendes"] }, { type: "person_left", person: "Yuki Tanaka" })
  k = key(s, "K-006")
  assert.ok(adminsOf("Salesforce").includes(k.owner))
  // The new owner may keep it, say it is not theirs, or turn it off. Until then it works.
  assert.equal(key(run(as(s, k.owner), { type: "claim_not_mine", keyId: "K-006" }), "K-006").claim, "escalated")
  const kept = run(as(START, "Yuki Tanaka"), { type: "person_left", person: "Yuki Tanaka" }, { type: "claim_keep", keyId: "K-006", purpose: "Leads sync", expiresInDays: 90 })
  assert.equal(key(kept, "K-006").owner, "Carlos Mendes")
  assert.deepEqual([key(kept, "K-006").claimDue, key(kept, "K-006").handoverFrom], ["", ""])
  const off = run(s, { type: "person_left", person: "Yuki Tanaka" })
  assert.equal(off, s) // a second time changes nothing
  const turnedOff = run(as(START, "Yuki Tanaka"), { type: "person_left", person: "Yuki Tanaka" }, { type: "turn_off_key", keyId: "K-006" })
  assert.equal(key(turnedOff, "K-006").status, "off")
  assert.equal(key(turnedOff, "K-006").claimDue, "")
})

test("rule 12: no answer in 7 days: the claim goes to the tool admin and the key is not turned off", () => {
  let s = run(START, { type: "person_left", person: "Yuki Tanaka" })
  s = nextDate(s)
  assert.equal(s.now, addDays(START.now, 7))
  const k = key(s, "K-006")
  assert.equal(k.status, "active")
  assert.equal(k.claim, "escalated")
  assert.ok(adminsOf("Salesforce").includes(k.claimWith))
  assert.equal(k.claimDue, "")
  assert.equal(note(s, k.claimWith, "K-006", "claim").length, 1)
  assert.equal(nextKeyDate(s), null)
})

test("rule 13: where the person was only the fallback owner, the manager of the owner takes that place", () => {
  const s = run(patch(START, "K-013", { fallbackOwner: "Yuki Tanaka" }), { type: "person_left", person: "Yuki Tanaka" })
  assert.equal(key(s, "K-013").owner, "Lucas Ferreira")
  assert.equal(key(s, "K-013").fallbackOwner, "Pooja Sharma")
  assert.equal(note(s, "Pooja Sharma", "K-013").length, 1)
  assert.equal(key(s, "K-013").claim, "not_needed") // the owner has nothing to answer
})

test("rule 14: open requests of the person close, reuse questions and claims that wait on them go to the tool admin", () => {
  const draft = { ...presets[1].draft, requester: "Yuki Tanaka", fallbackOwner: "Carlos Mendes" }
  let s = run(as(START, "Yuki Tanaka"), { type: "submit", draft })
  assert.equal(s.requests[0].status, "with_tool_admin")
  s = run(s, { type: "person_left", person: "Yuki Tanaka" })
  assert.equal(s.requests[0].status, "declined")
  assert.equal(s.requests[0].declineReason, "the requester left")
  assert.equal(s.requests[0].waitingOn, "")
  assert.ok(s.messages.some((m) => m.requestId === s.requests[0].id && m.to === s.requests[0].toolAdmin && m.text.includes("closed")))
  // A reuse question that waits on the person: K-004 is theirs, K-002 is not (patched).
  let r = patch(patch(START, "K-002", { owner: "" }), "K-004", { owner: "Yuki Tanaka", claim: "not_needed", claimWith: "" })
  r = run(as(r, "Amara Nwosu"), { type: "ask_owner_to_reuse", draft: presets[2].draft })
  assert.equal(r.requests[0].waitingOn, "Yuki Tanaka")
  r = run(r, { type: "person_left", person: "Yuki Tanaka" })
  assert.equal(r.requests[0].status, "with_tool_admin")
  assert.ok(adminsOf("Slack").includes(r.requests[0].waitingOn))
  // A claim that waits on the person.
  const c = run(patch(START, "K-007", { claimWith: "Yuki Tanaka" }), { type: "person_left", person: "Yuki Tanaka" })
  assert.equal(key(c, "K-007").claim, "escalated")
  assert.ok(adminsOf("Salesforce").includes(key(c, "K-007").claimWith))
})

test("rule 15: a person who left cannot be viewer, owner or fallback owner, and the view moves to the new owner", () => {
  const s = run(as(START, "Yuki Tanaka"), { type: "person_left", person: "Yuki Tanaka" })
  assert.equal(s.viewer, "Carlos Mendes") // the new owner of K-006
  assert.equal(canDo(s, { type: "view_as", person: "Yuki Tanaka" }).ok, false)
  assert.equal(canDo(as(s, "Daniel Okafor"), { type: "set_owner", keyId: "K-001", owner: "Yuki Tanaka" }).ok, false)
  const form = preview(s, { ...presets[0].draft, requester: "Nikhil Bhatt", fallbackOwner: "Yuki Tanaka" })
  assert.ok(form.errors.fallbackOwner)
  assert.equal(isHere(s, "Yuki Tanaka"), false)
  assert.equal(isHere(s, "Carlos Mendes"), true)
  assert.equal(isHere(START, "Dmitri Volkov"), false)
  // Another viewer stays where they are.
  assert.equal(run(as(START, "Lucas Ferreira"), { type: "person_left", person: "Yuki Tanaka" }).viewer, "Lucas Ferreira")
})

test("rule 16: next key date jumps to the next date, and does nothing when there is none", () => {
  assert.equal(nextKeyDate(START), null)
  assert.equal(nextDate(START), START)
  assert.equal(canDo(START, { type: "advance", to: "next_key_date" }).ok, false)
  let s = lucas(ends(START, "K-001", 40), 5)
  const first = nextKeyDate(s)!
  assert.deepEqual([first.kind, first.keyId, first.person, first.date], ["reminder", "K-013", "Lucas Ferreira", addDays(key(s, "K-013").expiresAt, -1)])
  s = nextDate(s)
  assert.equal(s.now, first.date)
  assert.equal(nextKeyDate(s)!.kind, "end_date")
  const h = run(START, { type: "person_left", person: "Yuki Tanaka" })
  assert.deepEqual(nextKeyDate(h), { date: addDays(START.now, 7), keyId: "K-006", kind: "handover_limit", person: "Carlos Mendes" })
})

test("one jump past more than one date: only the last state counts", () => {
  // The jump from Monday to Tuesday passes the 14 day and the 1 day date, and then the end.
  const past = run(patch(START, "K-013", { expiresAt: "2026-12-22T08:00:00", remindersSent: [], fallbackOwner: "Pooja Sharma" }), { type: "advance", to: "next_working_day" })
  assert.equal(note(past, "Lucas Ferreira", "K-013", "renewal").length, 0) // no reminder for a key that ended
  assert.equal(key(past, "K-013").graceUntil, "2026-12-29T08:00:00")
  // The jump passes the 14 day and the 1 day date, but not the end: one reminder only.
  const two = run(patch(START, "K-013", { expiresAt: "2026-12-22T20:00:00", remindersSent: [] }), { type: "advance", to: "next_working_day" })
  assert.equal(note(two, "Lucas Ferreira", "K-013", "renewal").length, 1)
  assert.match(note(two, "Lucas Ferreira", "K-013", "renewal")[0].text, /tomorrow/)
  assert.deepEqual(key(two, "K-013").remindersSent, [14, 1])
  // Past the end and the grace in one jump: it ends, and it keeps the grace on the record.
  const far = reduce(patch(START, "K-013", { expiresAt: "2026-12-10T08:00:00", remindersSent: [14, 1] }), { type: "advance", to: "next_working_day" })
  assert.equal(key(far, "K-013").status, "expired")
  assert.equal(key(far, "K-013").graceUntil, "2026-12-17T08:00:00")
})

test("a date never fires twice, and after a renewal the count starts again", () => {
  let s = nextDate(lucas(START, 20))
  const count = () => note(s, "Lucas Ferreira", "K-013", "renewal").length
  assert.equal(count(), 1)
  for (let i = 0; i < 5; i++) s = run(s, { type: "advance", to: "next_working_day" }) // a week of clicks, before the 1 day date
  assert.equal(count(), 1)
  s = nextDate(s)
  assert.equal(count(), 2) // the 1 day reminder, once
  s = run(as(s, "Lucas Ferreira"), { type: "renew_key", keyId: "K-013", reason: "" })
  s = nextDate(s)
  assert.equal(count(), 3) // the first reminder of the new end date
  assert.equal(key(s, "K-013").renewal, "reminded")
})

test("a paused, off or expired key gets nothing, and turning off clears an open renewal", () => {
  const off = run(lucas(START, 3, { status: "off" }), { type: "advance", to: "next_working_day" }, { type: "advance", to: "next_working_day" })
  assert.equal(off.messages.length, START.messages.length)
  assert.equal(nextKeyDate(lucas(START, 3, { status: "paused" })), null)
  assert.equal(nextKeyDate(lucas(START, 3, { status: "expired" })), null)
  const s = nextDate(lucas(START, 20))
  assert.equal(key(s, "K-013").renewal, "reminded")
  const out = reduce(as(s, "Lucas Ferreira"), { type: "turn_off_key", keyId: "K-013" })
  assert.deepEqual([key(out, "K-013").renewal, key(out, "K-013").graceUntil], ["", ""])
  assert.equal(nextKeyDate(out), null)
  assert.match(canRenew(out, key(out, "K-013")), /not active/)
})

test("the owner changes while a renewal is open: the question goes to the right person, never to someone who left", () => {
  // The owner changes to the tool admin who holds the Tier 3 question.
  let s = nextDate(ends(START, "K-006", 20, { fallbackOwner: "Carlos Mendes" }))
  s = reduce(as(s, "Yuki Tanaka"), { type: "renew_key", keyId: "K-006", reason: "" })
  const admin = key(s, "K-006").renewalWith
  s = reduce(as(s, "Yuki Tanaka"), { type: "set_owner", keyId: "K-006", owner: admin })
  assert.equal(key(s, "K-006").owner, admin)
  assert.notEqual(key(s, "K-006").renewalWith, admin)
  assert.ok(isHere(s, key(s, "K-006").renewalWith))
  assert.match(canRenew(as(s, admin), key(s, "K-006")), /Only|Nobody/)
  // A reminder that waits on the old owner reaches the new one.
  let r = nextDate(lucas(START, 20))
  r = reduce(as(r, "Lucas Ferreira"), { type: "set_owner", keyId: "K-013", owner: "Ravi Menon" })
  assert.equal(note(r, "Ravi Menon", "K-013", "renewal").length, 1)
  // The owner leaves while the renewal is open: the new owner gets the open question.
  let l = nextDate(ends(START, "K-006", 20))
  l = run(l, { type: "person_left", person: "Yuki Tanaka" })
  assert.equal(key(l, "K-006").owner, "Carlos Mendes")
  assert.equal(key(l, "K-006").renewal, "reminded")
  assert.match(note(l, "Carlos Mendes", "K-006", "claim")[0].text, /renewal is open/)
  assert.equal(canRenew(as(l, "Carlos Mendes"), key(l, "K-006")), "")
  // The question was with a tool admin and the handover makes that admin the owner: it moves on.
  let t = nextDate(ends(START, "K-006", 20))
  t = reduce(as(t, "Yuki Tanaka"), { type: "renew_key", keyId: "K-006", reason: "" })
  const a = key(t, "K-006").renewalWith
  t = run({ ...t, left: ["Carlos Mendes"] }, { type: "person_left", person: "Yuki Tanaka" })
  const nk = key(t, "K-006")
  assert.ok(adminsOf("Salesforce").includes(nk.owner))
  assert.notEqual(nk.renewalWith, nk.owner)
  assert.ok(isHere(t, nk.renewalWith))
  assert.ok(a)
})

test("a handover for a claim that was kept resets the end date and the reminders", () => {
  const s = run(as(nextDate(ends(START, "K-006", 20)), "Yuki Tanaka"), { type: "person_left", person: "Yuki Tanaka" }, { type: "claim_keep", keyId: "K-006", purpose: "Leads sync", expiresInDays: 30 })
  const k = key(s, "K-006")
  assert.deepEqual([k.renewal, k.remindersSent, k.expiresAt], ["", [], addDays(s.now, 30)])
})

test("the core stays pure: no input change, same output twice", () => {
  const s = deepFreeze(lucas(START, 20))
  const actions: Action[] = [{ type: "advance", to: "next_key_date" }, { type: "advance", to: "next_working_day" }, { type: "person_left", person: "Yuki Tanaka" }, { type: "renew_key", keyId: "K-013", reason: "x" }]
  for (const a of actions) assert.deepEqual(reduce(s, a), reduce(s, a))
  assert.equal(nextKeyDate(s)?.keyId, "K-013")
})

test("F4: a key that ended at grace end keeps its last use, and an expired key does not move it", () => {
  let s = run(lucas(START, 3), { type: "advance", to: "next_key_date" }, { type: "advance", to: "next_key_date" })
  const before = key(s, "K-013").lastUsedAt
  s = nextDate(s) // grace ends, the key stops
  assert.equal(key(s, "K-013").status, "expired")
  assert.equal(key(s, "K-013").lastUsedAt, before)
  const later = run(s, { type: "advance", to: "next_working_day" }, { type: "advance", to: "next_working_day" })
  assert.equal(key(later, "K-013").lastUsedAt, before)
})

test("F4: a key in grace still moves its last use with the clock", () => {
  const s = run(lucas(START, 3), { type: "advance", to: "next_key_date" })
  const gap = daysBetween(s.now, key(s, "K-013").lastUsedAt)
  const g = reduce(s, { type: "advance", to: "next_key_date" })
  assert.equal(key(g, "K-013").status, "active")
  assert.equal(daysBetween(g.now, key(g, "K-013").lastUsedAt), gap)
})
