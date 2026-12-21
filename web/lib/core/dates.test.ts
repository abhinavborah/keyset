// Dates a person reads: short in the clock year, with the year in another year, never split over two lines.
import assert from "node:assert/strict"
import test from "node:test"
import { dayText } from "./time.ts"

test("dayText: same year has no year, other years have one, spaces do not break", () => {
  assert.equal(dayText("2026-12-22T09:00:00", "2026-03-21T10:00:00"), "21\u00a0Mar")
  assert.equal(dayText("2026-12-22T09:00:00", "2027-03-21"), "21\u00a0Mar\u00a02027")
  assert.equal(dayText("2026-12-22", ""), "")
  assert.doesNotMatch(dayText("2026-12-22", "2027-03-21"), / /)
})

test("texts of a whole key life, with a refused renewal and a leaver, show no ISO date", async () => {
  const { reduce } = await import("./reducer.ts")
  const { seedState } = await import("./state.ts")
  const { addDays } = await import("./time.ts")
  let s = seedState()
  const end = addDays(s.now, 30)
  s = { ...s, keys: s.keys.map((k) => (k.id === "K-013" ? { ...k, expiresAt: end, fallbackOwner: "Pooja Sharma", remindersSent: [] } : k)) }
  s = reduce(s, { type: "person_left", person: "Yuki Tanaka" })
  for (let i = 0; i < 8; i++) s = reduce(s, { type: "advance", to: "next_key_date" }) // reminders, end date, grace, grace end
  const texts = [...s.messages.map((m) => m.text), ...s.keys.flatMap((k) => k.history.map((e) => e.text))]
  assert.ok(texts.length > 5)
  for (const t of texts) assert.doesNotMatch(t, /\d{4}-\d{2}-\d{2}/, t)
})
