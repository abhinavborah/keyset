import assert from "node:assert/strict"
import test from "node:test"
import { MAX_STEPS, tourIntro, tourSteps } from "./tour-steps.ts"

const pages = ["/home", "/chat", "/approvals", "/keys", "/keys/record", "/claims"]

test("every app page has a tour", () => {
  assert.deepEqual(Object.keys(tourSteps).sort(), [...pages].sort())
})

test("each page tour has enough steps, each with a unique mark", () => {
  for (const p of pages.slice(1)) {
    assert.ok(tourSteps[p].length >= 3, `${p} has ${tourSteps[p].length} steps`)
    const ats = tourSteps[p].map((s) => s.at)
    assert.equal(new Set(ats).size, ats.length, `${p} repeats a mark`)
  }
  assert.ok(MAX_STEPS <= 5)
})

test("step text is short, plain and has no dash or emoji", () => {
  for (const [p, list] of Object.entries(tourSteps)) {
    for (const s of list) {
      const all = `${s.title} ${s.text}`
      assert.ok(!/[\u2013\u2014]|--|\p{Extended_Pictographic}/u.test(all), `${p} ${s.at}: dash or emoji`)
      if (p !== "/home") assert.ok(s.text.split(/(?<=\.)\s/).length <= 2, `${p} ${s.at}: over two sentences`)
    }
  }
})

test("every page with a tour has a short offer, plain and without dashes", () => {
  assert.deepEqual(Object.keys(tourIntro).sort(), Object.keys(tourSteps).sort())
  for (const [p, { text }] of Object.entries(tourIntro)) {
    assert.ok(text.length <= 90, `${p}: offer too long`)
    assert.ok(!/[\u2013\u2014]|--|\p{Extended_Pictographic}/u.test(text), `${p}: dash or emoji`)
  }
})
