import assert from "node:assert/strict"
import { test } from "node:test"

import { score } from "./search.ts"

const pooja = "Pooja Sharma Finance Finance Manager Stripe"

test("matches words in any order and from the start of a word", () => {
  assert.equal(score(pooja, "sharma poo"), 1)
  assert.equal(score("K-014 deploy-notifier Slack", "k-014"), 1)
  assert.equal(score(pooja, "  "), 1)
})
test("matches related words and one small typo, below a direct match", () => {
  for (const q of ["billing", "refund", "pooaj", "shrama", "sharrma", "managr"]) {
    const s = score(pooja, q)
    assert.ok(s > 0 && s < 1, `${q} gave ${s}`)
  }
})
test("every word must match, and scattered letters never do", () => {
  assert.equal(score(pooja, "pooja github"), 0)
  assert.equal(score(pooja, "psf"), 0)
  assert.equal(score(pooja, "zzzz"), 0)
})
