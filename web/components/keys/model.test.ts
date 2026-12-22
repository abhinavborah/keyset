import assert from "node:assert/strict"
import test from "node:test"
import { isLive, unusedDays, QUICK } from "./model.ts"
import { seedState } from "../../lib/core/state.ts"

test("a key made today and never used is not unused over 180 days", () => {
  const s = seedState()
  const k = { ...s.keys[0], createdAt: s.now.slice(0, 10), lastUsedAt: "" }
  assert.equal(unusedDays(s, k), 0)
  assert.equal(QUICK.find((f) => f.id === "unused")!.test(s, k), false)
})

test("a key never used counts from its creation day", () => {
  const s = seedState()
  const k = { ...s.keys[0], createdAt: "2025-01-01", lastUsedAt: "" }
  assert.ok(unusedDays(s, k) > 180)
})

test("fresh data: 6 of 32 keys unused over 180 days", () => {
  const s = seedState()
  assert.equal(s.keys.length, 32)
  assert.equal(s.keys.filter((k) => QUICK.find((f) => f.id === "unused")!.test(s, k)).length, 6)
})

test("isLive: active and paused only", () => {
  const s = seedState()
  const k = s.keys[0]
  assert.equal(isLive({ ...k, status: "active" }), true)
  assert.equal(isLive({ ...k, status: "paused" }), true)
  assert.equal(isLive({ ...k, status: "off" }), false)
  assert.equal(isLive({ ...k, status: "expired" }), false)
})

test("gapCount: fresh data is 19 of 32; a turned off key leaves both numbers", async () => {
  const { gapCount } = await import("./model.ts")
  const s = seedState()
  const g = gapCount(s.keys)
  assert.equal(g.gaps, 19)
  assert.equal(g.live.length, 32)
  const bad = s.keys.find((k) => !k.owner)!
  const g2 = gapCount(s.keys.map((k) => (k === bad ? { ...k, status: "off" as const } : k)))
  assert.equal(g2.gaps, 18)
  assert.equal(g2.live.length, 31)
})

test("quick chips count live keys only; Ended counts the rest", () => {
  const s = seedState()
  const off = s.keys.find((k) => !k.owner)!
  const s2 = { ...s, keys: s.keys.map((k) => (k === off ? { ...k, status: "off" as const } : k)) }
  const n = (id: string, st = s2) => st.keys.filter((k) => QUICK.find((f) => f.id === id)!.test(st, k)).length
  assert.equal(n("noowner"), s.keys.filter((k) => !k.owner).length - 1)
  assert.equal(n("ended"), 1)
})
