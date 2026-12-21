"use client"
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { nextSort, parseSort, type SortState } from "@/lib/sort"
import { cn } from "@/lib/utils"

/** A sortable column. `asc` and `desc` say in words what each direction means to a person. */
export type SortCol = { id: string; label: string; asc: string; desc: string }

/** The three marks have one size, so a header never moves when its state changes. */
const Mark = ({ dir }: { dir?: "asc" | "desc" }) => {
  const props = { "aria-hidden": true, size: 14, strokeWidth: 1.75, className: "shrink-0" } as const
  return dir === "asc" ? <ArrowUp {...props} /> : dir === "desc" ? <ArrowDown {...props} /> : <ChevronsUpDown {...props} className="shrink-0 opacity-50" />
}

/** A column header that sorts. One look for every table: normal weight, muted until it is the active column. */
export function SortHead({ col, sort, onSort, className }: { col: SortCol; sort: SortState; onSort: (id: string) => void; className?: string }) {
  const on = sort?.id === col.id ? sort.dir : undefined
  return (
    <th
      scope="col"
      aria-sort={on ? (on === "asc" ? "ascending" : "descending") : "none"}
      className={cn("type-meta type-regular h-11 bg-paper text-left align-middle whitespace-nowrap text-muted-foreground first:rounded-tl-xl last:rounded-tr-xl", on && "text-foreground", className)}
    >
      <button
        type="button"
        aria-label={`Sort by ${col.label.toLowerCase()}`}
        onClick={() => onSort(col.id)}
        className="motion-state -mx-1 inline-flex h-11 items-center gap-1 rounded-chip px-1 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        {col.label}
        <Mark dir={on} />
      </button>
    </th>
  )
}

/** The words for the live message and the phone menu. */
export function sortText(cols: readonly SortCol[], sort: SortState): string {
  const c = cols.find((x) => x.id === sort?.id)
  return c && sort ? `Sorted by ${c.label.toLowerCase()}, ${sort.dir === "asc" ? c.asc : c.desc}` : "Not sorted, in the usual order"
}

/** A polite message for screen readers, shown to nobody. */
export function SortStatus({ cols, sort }: { cols: readonly SortCol[]; sort: SortState }) {
  return <p className="sr-only" role="status" aria-live="polite">{sortText(cols, sort)}</p>
}

/** The phone version: a Sort button with the same three states for each column. The menu stays open, so one tap goes to the next state. */
export function SortMenu({ cols, sort, onSort }: { cols: readonly SortCol[]; sort: SortState; onSort: (id: string) => void }) {
  const c = cols.find((x) => x.id === sort?.id)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" aria-label={sort ? sortText(cols, sort) : "Sort"} className={cn(sort && "border-primary bg-selected")}>
          {c ? `Sort: ${c.label}` : "Sort"}
          <Mark dir={sort?.dir} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-72">
        {cols.map((x) => {
          const on = sort?.id === x.id ? sort.dir : undefined
          return (
            <DropdownMenuItem key={x.id} className="min-h-11 justify-between gap-6" onSelect={(e) => { e.preventDefault(); onSort(x.id) }}>
              <span className={cn("whitespace-nowrap", on && "type-label")}>{x.label}</span>
              <span className="type-meta flex items-center gap-1 whitespace-nowrap text-muted-foreground">{on ? (on === "asc" ? x.asc : x.desc) : null}<Mark dir={on} /></span>
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/**
 * Keep the sort in the address as `sort` and `dir`. A new sort removes the keys in `reset`
 * (page numbers), so the list starts on page 1. Other values stay.
 */
export function useSortParams(cols: readonly SortCol[], reset: readonly string[]): [SortState, (id: string) => void] {
  const router = useRouter()
  const path = usePathname()
  const sp = useSearchParams()
  const sort = parseSort(sp.get("sort"), sp.get("dir"), cols.map((c) => c.id))
  const onSort = (id: string) => {
    const next = nextSort(sort, id)
    const q = new URLSearchParams(sp.toString())
    q.delete("sort")
    q.delete("dir")
    if (next) { q.set("sort", next.id); if (next.dir === "desc") q.set("dir", "desc") }
    for (const k of reset) q.delete(k)
    const s = q.toString()
    router.replace(s ? `${path}?${s}` : path, { scroll: false })
  }
  return [sort, onSort]
}
