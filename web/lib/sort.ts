/** Column sort rule shared by the tables. Plain logic, no React. */
export type Dir = "asc" | "desc"
/** null means not set: the natural order of the table. */
export type SortState = { id: string; dir: Dir } | null
/** An empty value (null, undefined, NaN, "") goes last. */
export type Cell = string | number | null | undefined

/** Not set, ascending, descending, not set. Another column starts at ascending. */
export function nextSort(cur: SortState, id: string): SortState {
  if (cur?.id !== id) return { id, dir: "asc" }
  return cur.dir === "asc" ? { id, dir: "desc" } : null
}

/** Read the address values. An unknown column or a missing column gives not set. */
export function parseSort(id: string | null, dir: string | null, ids: readonly string[]): SortState {
  if (!id || !ids.includes(id)) return null
  return { id, dir: dir === "desc" ? "desc" : "asc" }
}

const words = new Intl.Collator("en", { numeric: true, sensitivity: "base" })
const empty = (v: Cell) => v === null || v === undefined || v === "" || (typeof v === "number" && Number.isNaN(v))

/**
 * Sort a copy of the rows. Not set returns the rows as they came.
 * Empty values go last in both directions, except for columns in `high`:
 * there an empty value counts as the greatest one, so it is last in ascending and first in descending.
 * Equal values keep their order, in both directions.
 */
export function sortRows<T>(rows: readonly T[], sort: SortState, value: (row: T, id: string) => Cell, high: readonly string[] = []): T[] {
  if (!sort) return [...rows]
  const sign = sort.dir === "desc" ? -1 : 1
  const top = high.includes(sort.id)
  return [...rows].sort((a, b) => {
    const x = value(a, sort.id)
    const y = value(b, sort.id)
    const ex = empty(x)
    const ey = empty(y)
    if (ex || ey) {
      if (ex && ey) return 0
      return (ex ? 1 : -1) * (top ? sign : 1)
    }
    const c = typeof x === "number" && typeof y === "number" ? x - y : words.compare(String(x), String(y))
    return c * sign
  })
}
