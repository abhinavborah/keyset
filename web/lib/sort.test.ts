import assert from "node:assert/strict"
import { test } from "node:test"

import { nextSort, parseSort, sortRows, type Cell } from "./sort.ts"

type Row = { n: string; v: Cell }
const rows: Row[] = [{ n: "a", v: 3 }, { n: "b", v: null }, { n: "c", v: 1 }, { n: "d", v: 3 }, { n: "e", v: NaN }]
const val = (r: Row) => r.v
const names = (r: Row[]) => r.map((x) => x.n).join("")

test("click cycles not set, ascending, descending, not set", () => {
  const a = nextSort(null, "x")
  assert.deepEqual(a, { id: "x", dir: "asc" })
  const d = nextSort(a, "x")
  assert.deepEqual(d, { id: "x", dir: "desc" })
  assert.equal(nextSort(d, "x"), null)
})
test("another column starts at ascending", () => {
  assert.deepEqual(nextSort({ id: "x", dir: "desc" }, "y"), { id: "y", dir: "asc" })
})
test("not set keeps the natural order and does not change the input", () => {
  const copy = [...rows]
  assert.equal(names(sortRows(rows, null, val)), "abcde")
  assert.deepEqual(rows, copy)
})
test("empty values are last in both directions, equal values keep their order", () => {
  assert.equal(names(sortRows(rows, { id: "v", dir: "asc" }, val)), "cadbe")
  assert.equal(names(sortRows(rows, { id: "v", dir: "desc" }, val)), "adcbe")
})
test("a high column puts empty last in ascending and first in descending", () => {
  assert.equal(names(sortRows(rows, { id: "v", dir: "asc" }, val, ["v"])), "cadbe")
  assert.equal(names(sortRows(rows, { id: "v", dir: "desc" }, val, ["v"])), "beadc")
})
test("words sort without case and with numbers in order", () => {
  const w = [{ n: "1", v: "K-10" }, { n: "2", v: "k-2" }, { n: "3", v: "B" }]
  assert.equal(names(sortRows(w, { id: "v", dir: "asc" }, val)), "321")
})
test("the address values are checked", () => {
  assert.deepEqual(parseSort("used", "desc", ["used"]), { id: "used", dir: "desc" })
  assert.deepEqual(parseSort("used", null, ["used"]), { id: "used", dir: "asc" })
  assert.equal(parseSort("bad", "desc", ["used"]), null)
  assert.equal(parseSort(null, "desc", ["used"]), null)
})
