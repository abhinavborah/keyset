// Rules 17 to 20: a claim on a key with no owner that nobody answers in 30 days.
import assert from "node:assert/strict"
import test from "node:test"
import type { AppState } from "../types.ts"
import { PAUSE_LOG, runCampaign } from "./campaign.ts"
import { securityPeople } from "./data.ts"
import { moveUse, runDates } from "./lifecycle.ts"
import { reduce } from "./reducer.ts"
import { seedState } from "./state.ts"
import { addDays } from "./time.ts"

const START = seedState()
const key = (s: AppState, id: string) => s.keys.find((k) => k.id === id)!
/** A clock jump to a date, as the clock step does it for keys. */
const jump = (s: AppState, now: string): AppState => runCampaign(runDates(moveUse({ ...s, now }, s.now)))
const days = (s: AppState, n: number) => jump(s, addDays(s.now, n))
const as = (s: AppState, person: string) => reduce(s, { type: "view_as", person })
const mail = (s: AppState, to: string, id: string) => s.messages.filter((m) => m.to === to && m.keyIds?.includes(id))

test("the seed does not change: same keys, same claims", () => {
  assert.equal(START.keys.length, 32)
  assert.equal(START.keys.filter((k) => k.claim === "waiting").length, 15)
  assert.equal(START.keys.filter((k) => k.claim === "no_answer").length, 0)
  assert.equal(START.messages.length, jump(START, START.now).messages.length)
})

test("rules 17, 18 and 20: K-007 (not used) pauses on 20 Jan and turns off on 3 Feb in one jump of 76 days", () => {
  const s = jump(START, addDays(START.now, 76))
  const k = key(s, "K-007")
  assert.equal(k.status, "off")
  assert.equal(k.claim, "no_answer")
  assert.equal(k.pausedAt, "2027-01-20T09:00:00")
  assert.deepEqual(k.history.slice(-2).map((h) => [h.at, h.actor, h.text]), [
    ["2027-01-20T09:00:00", "Keybot", PAUSE_LOG],
    ["2027-02-03T09:00:00", "Keybot", "Paused for 14 days with no owner. Turned off."],
  ])
  assert.equal(PAUSE_LOG, "No answer in 30 days. Paused for 14 days, then turned off.")
  // The person who was asked is told twice, with the date of the turn off in the first message.
  const told = mail(s, "Nikhil Bhatt", "K-007").filter((m) => m.at >= "2027-01-20")
  assert.deepEqual(told.map((m) => m.at), ["2027-01-20T09:00:00", "2027-02-03T09:00:00"])
  assert.match(told[0].text, /3\u00a0Feb/)
  const admin = mail(s, "Ibrahim Yusuf", "K-007").filter((m) => m.at >= "2027-01-20")
  assert.equal(admin.length, 2)
})

test("rule 17: nothing happens before the limit", () => {
  const s = days(START, 29)
  assert.equal(key(s, "K-007").status, "active")
  assert.equal(key(s, "K-007").claim, "waiting")
})

test("rule 19: K-027 (something depends on it) is never paused. The claim goes up, and it stays open", () => {
  const first = key(START, "K-027").claimWith
  const s = days(START, 76)
  const k = key(s, "K-027")
  assert.equal(k.status, "active")
  assert.equal(k.claim, "escalated")
  assert.notEqual(k.claimWith, first)
  assert.equal(k.claimSince, "")
  assert.match(k.history.at(-1)!.text, /^No answer in 30 days\./)
  assert.equal(k.history.at(-1)!.at, "2027-01-20T09:00:00")
  // Open until someone answers: a year later it is still the same claim, with no second step.
  const later = days(s, 365)
  assert.equal(key(later, "K-027").claim, "escalated")
  assert.equal(key(later, "K-027").history.length, k.history.length)
})

test("rule 19: a key used in the last 7 days goes to the tool admin, and security is told", () => {
  const s = days(START, 30)
  const k = key(s, "K-004") // used 3 days before the start, asked: Ravi Menon
  assert.equal(k.status, "active")
  assert.equal(k.claim, "escalated")
  const to = k.claimWith
  assert.notEqual(to, "Ravi Menon")
  assert.equal(mail(s, to, "K-004").filter((m) => m.kind === "claim").length, 1)
  assert.ok(securityPeople.some((p) => mail(s, p, "K-004").some((m) => m.at.startsWith("2027-01-20"))))
})

test("rule 19: a tool admin who was asked is skipped, and security gets it alone", () => {
  const start = key(START, "K-027").claimWith
  assert.ok(start) // the tool admin of the tool, because the creator left
  const s = days(START, 30)
  const to = key(s, "K-027").claimWith
  assert.ok(securityPeople.includes(to))
  const sec = s.messages.filter((m) => m.keyIds?.includes("K-027") && m.at.startsWith("2027-01-20") && securityPeople.includes(m.to))
  assert.deepEqual(sec.map((m) => m.to), [to]) // one card, no second message to another person of security
})

test("rule 17: keep on day 29 stops the limit", () => {
  let s = as(days(START, 29), "Nikhil Bhatt")
  s = reduce(s, { type: "claim_keep", keyId: "K-007", purpose: "Sales export", expiresInDays: 90 })
  assert.equal(key(s, "K-007").claim, "kept")
  const later = days(s, 60)
  assert.equal(key(later, "K-007").status, "active")
  assert.equal(key(later, "K-007").pausedAt, "")
})

test("rule 17: not mine gives the new person 30 days", () => {
  let s = as(days(START, 29), "Nikhil Bhatt")
  s = reduce(s, { type: "claim_not_mine", keyId: "K-007" })
  const to = key(s, "K-007").claimWith
  assert.notEqual(to, "Nikhil Bhatt")
  assert.equal(key(days(s, 29), "K-007").status, "active") // day 58 from the start, day 29 for the new person
  const paused = days(s, 30)
  assert.equal(key(paused, "K-007").status, "paused")
  assert.equal(key(paused, "K-007").pausedAt, "2027-02-18T09:00:00")
})

test("rule 18: turning back on gives 30 new days", () => {
  const s = days(START, 31)
  assert.equal(key(s, "K-007").status, "paused")
  const on = reduce(as(s, "Nikhil Bhatt"), { type: "turn_on_key", keyId: "K-007" })
  assert.equal(key(on, "K-007").status, "active")
  assert.equal(key(on, "K-007").claim, "waiting")
  assert.equal(key(on, "K-007").claimSince, on.now)
  assert.equal(key(days(on, 29), "K-007").status, "active")
  assert.equal(key(days(on, 30), "K-007").status, "paused")
})

test("rule 17: a handover claim is not touched", () => {
  let s = reduce(START, { type: "person_left", person: "Yuki Tanaka" })
  const handed = s.keys.find((k) => k.handoverFrom === "Yuki Tanaka")!
  assert.ok(handed.owner)
  s = days(s, 6)
  assert.equal(key(s, handed.id).status, "active")
  s = days(s, 60)
  assert.equal(key(s, handed.id).status, "active")
  assert.ok(key(s, handed.id).history.every((h) => !h.text.startsWith("No answer in 30 days")))
})

test("rule 20: one message for each person and event, also for several keys on one day", () => {
  const s = days(START, 30)
  const paused = s.keys.filter((k) => k.claim === "no_answer")
  assert.ok(paused.length >= 2)
  for (const person of new Set(paused.map((k) => k.claimWith))) {
    const mine = paused.filter((k) => k.claimWith === person)
    const cards = s.messages.filter((m) => m.to === person && m.at.startsWith("2027-01-20") && m.text.startsWith("Nobody answered in 30 days") && m.text.includes("paused"))
    assert.equal(cards.length, 1)
    for (const k of mine) assert.ok(cards[0].keyIds!.includes(k.id)) // the tool admin also gets the keys of others in the same message
  }
})

test("rule 20: stepping day by day ends in the same state as one jump", () => {
  let step = START
  for (let i = 0; i < 76; i++) step = days(step, 1)
  const one = days(START, 76)
  assert.deepEqual(step.keys, one.keys)
  const text = (s: AppState) => s.messages.filter((m) => m.at >= "2027-01-01").map((m) => [m.to, m.at, m.kind, m.text, m.keyIds])
  assert.deepEqual(text(step), text(one))
})

test("rule 20: the step 'next key date' does not stop at the 30 day limit", () => {
  const s = reduce(START, { type: "advance", to: "next_key_date" })
  assert.equal(s, START) // no key has a date ahead in the seed: the step does nothing
})

test("clock step: go to the claim limit shows the pause at once, and does nothing when no claim waits", () => {
  const s = reduce(START, { type: "advance", to: "claim_limit" })
  assert.ok(s.now > START.now)
  assert.ok(s.keys.some((k) => k.status === "paused" && k.claim === "no_answer"))
  const none = { ...START, keys: START.keys.map((k) => ({ ...k, claim: k.claim === "waiting" || k.claim === "escalated" ? ("kept" as const) : k.claim })) }
  assert.equal(reduce(none, { type: "advance", to: "claim_limit" }), none)
})
