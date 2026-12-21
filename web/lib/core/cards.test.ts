// A reminder, renewal or claim card shows the answer it got, not the latest line of the key.
import assert from "node:assert/strict"
import test from "node:test"
import type { Action, AppState, KeyRecord } from "../types.ts"
import { cardAnswer } from "./cards.ts"
import { reduce } from "./reducer.ts"
import { seedState } from "./state.ts"
import { addDays } from "./time.ts"

const run = (s: AppState, ...list: Action[]) => list.reduce(reduce, s)
const as = (s: AppState, person: string) => reduce(s, { type: "view_as", person })
const next = (s: AppState) => reduce(s, { type: "advance", to: "next_key_date" })
const patch = (s: AppState, id: string, p: Partial<KeyRecord>): AppState => ({ ...s, keys: s.keys.map((k) => (k.id === id ? { ...k, ...p } : k)) })
const cards = (s: AppState, to: string, id: string) => s.messages.filter((m) => m.to === to && m.kind === "renewal" && m.keyIds?.[0] === id)
const answer = (s: AppState, to: string, id: string, i: number) => cardAnswer(s, cards(s, to, id)[i], id)
// K-013: Jira, Tier 2, owner Lucas Ferreira, used 2 days before the start.
const lucasKey = (days: number) => patch(seedState(), "K-013", { expiresAt: addDays(seedState().now, days), fallbackOwner: "Pooja Sharma", remindersSent: [] })

test("renew twice: each card shows its own renewal", () => {
  let s = as(next(lucasKey(30)), "Lucas Ferreira")
  s = run(s, { type: "renew_key", keyId: "K-013", reason: "" })
  const first = answer(s, "Lucas Ferreira", "K-013", 0)
  s = as(next(s), "Lucas Ferreira")
  s = run(s, { type: "renew_key", keyId: "K-013", reason: "" })
  assert.equal(cards(s, "Lucas Ferreira", "K-013").length, 2)
  assert.match(first, /^Renewed for 90 days/)
  assert.match(answer(s, "Lucas Ferreira", "K-013", 1), /^Renewed for 90 days/)
  assert.notEqual(first, answer(s, "Lucas Ferreira", "K-013", 1)) // two dates, two lines
})

test("renew then refuse: the first card shows the ask, the admin card shows the no", () => {
  let s = patch(seedState(), "K-006", { expiresAt: addDays(seedState().now, 30), remindersSent: [], fallbackOwner: "Carlos Mendes" }) // Tier 3
  s = as(next(s), "Yuki Tanaka")
  s = run(s, { type: "renew_key", keyId: "K-006", reason: "" })
  const admin = key(s).renewalWith
  assert.ok(admin)
  s = run(as(s, admin), { type: "refuse_renewal", keyId: "K-006", reason: "Not needed." })
  assert.match(answer(s, "Yuki Tanaka", "K-006", 0), /^Asked to renew/)
  assert.match(cardAnswer(s, cards(s, admin, "K-006")[0], "K-006"), /said no/)
})
const key = (s: AppState) => s.keys.find((k) => k.id === "K-006")!

test("no answer: the old reminder says what came next", () => {
  const s = next(next(lucasKey(30))) // 14 day reminder, then the 1 day reminder
  assert.match(answer(s, "Lucas Ferreira", "K-013", 0), /^No answer\. Reminder sent: the key ends in 1 day/)
  assert.match(answer(s, "Lucas Ferreira", "K-013", 1), /^Reminder sent: the key ends in 1 day/) // newest card: its own line
})

test("claim then reminder: the claim card ends at the reminder", () => {
  let s = patch(seedState(), "K-006", { expiresAt: addDays(seedState().now, 20), remindersSent: [], fallbackOwner: "" })
  s = reduce(s, { type: "person_left", person: "Yuki Tanaka" })
  const claim = s.messages.find((m) => m.kind === "claim" && m.keyIds?.includes("K-006"))!
  assert.equal(cardAnswer(s, claim, "K-006"), s.keys.find((k) => k.id === "K-006")!.history.at(-1)!.text) // no later card: the last line
  s = next(s) // the 14 day reminder comes while the claim waits
  assert.match(cardAnswer(s, claim, "K-006"), /^No answer\. Reminder sent/)
  const owner = s.keys.find((k) => k.id === "K-006")!.claimWith
  s = run(as(s, owner), { type: "claim_keep", keyId: "K-006", purpose: "Leads", expiresInDays: 90 })
  assert.match(cardAnswer(s, claim, "K-006"), /^No answer\. Reminder sent/) // the claim card does not take the later keep
})

test("a claim that ended in a 30 day pause shows that line", () => {
  const line = "No answer in 30 days. Paused for 14 days, then turned off."
  let s = seedState()
  const k = s.keys.find((x) => x.id === "K-006")!
  s = patch(s, "K-006", { claim: "turned_off", history: [...k.history, { at: addDays(s.now, 30), actor: "Keybot", text: line }] })
  const card = { id: "M-x", to: "Carlos Mendes", at: s.now, kind: "claim" as const, text: "Claim", keyIds: ["K-006"] }
  s = { ...s, messages: [...s.messages, card] }
  assert.equal(cardAnswer(s, card, "K-006"), line)
})
