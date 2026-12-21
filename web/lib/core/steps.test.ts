import assert from "node:assert/strict"
import test from "node:test"
import type { AccessRequest } from "../types.ts"
import { stepsFor } from "./steps.ts"

const r = (o: Partial<AccessRequest>) => o as AccessRequest

test("F8: a decline at the tool admin drops Security and later steps", () => {
  const out = stepsFor(r({ status: "declined", tier: "3", toolAdminApproved: null }))
  assert.deepEqual(out, { steps: ["Asked", "Tool admin"], at: 1, failed: true })
})

test("F8: a decline by security keeps Tool admin as done and fails Security", () => {
  const out = stepsFor(r({ status: "declined", tier: "3", toolAdminApproved: "asked" }))
  assert.deepEqual(out, { steps: ["Asked", "Tool admin", "Security"], at: 2, failed: true })
})

test("F8: a declined tier 2 request stops at the tool admin", () => {
  assert.deepEqual(stepsFor(r({ status: "declined", tier: "2", toolAdminApproved: null })), { steps: ["Asked", "Tool admin"], at: 1, failed: true })
})

test("stepsFor: other paths keep their steps", () => {
  assert.deepEqual(stepsFor(r({ status: "with_security", tier: "3" })).steps, ["Asked", "Tool admin", "Security", "Key ready"])
  assert.deepEqual(stepsFor(r({ status: "reused" })), { steps: ["Asked", "Key owner", "Done"], at: 2 })
  assert.equal(stepsFor(r({ status: "emergency_live", tier: "Emergency" })).steps.includes("Key live"), true)
})

test("F9: no decline reason offers a grant to accept", async () => {
  const { declineReasons, seedState, presets } = await import("./state.ts")
  const { reduce } = await import("./reducer.ts")
  let s = reduce(seedState(), { type: "view_as", person: "Lucas Ferreira" })
  s = reduce(s, { type: "submit", draft: presets.find((p) => p.id === "R-002")!.draft })
  const r = s.requests.find((x) => x.id === "R-002")!
  for (const d of declineReasons(s, r)) assert.doesNotMatch(d.nextStep, /accept/i)
})
