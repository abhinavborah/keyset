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
