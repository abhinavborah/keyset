"use client"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useCallback, useLayoutEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** Height of the bar, and the gap above it. A list leaves this room when it measures its page size. */
export const PAGER_H = 48
export const PAGER_GAP = 12
/** Rows or cards on a page on phones, where the page scrolls as usual. */
export const PHONE_SIZE = 6
/** Used for the one frame before the first measure. The measure runs before paint. */
const FIRST_GUESS = 6

export const isWide = () => typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

function scrollParent(el: HTMLElement): HTMLElement {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY
    if (o === "auto" || o === "scroll") return p
  }
  return document.documentElement
}

/**
 * Measure how much room a list has, and turn it into a page size.
 * "below": the room from the top of el to the bottom of the scrolling body, after its bottom padding.
 * "self": the height of el, which does not depend on its content.
 * compute runs on mount and when the window or the body changes size, never when the content changes,
 * so an opened card does not change the page size. Pass on=false while el is not on the page.
 * The first value comes before the first paint, so the page never shows all rows and then shrinks.
 */
export function useFit<T>(ref: React.RefObject<HTMLElement | null>, mode: "below" | "self", compute: (room: number, el: HTMLElement) => T, on = true): T | null {
  const [fit, setFit] = useState<T | null>(null)
  const fn = useRef(compute)
  useLayoutEffect(() => { fn.current = compute })
  useLayoutEffect(() => {
    const el = ref.current
    if (!on || !el) return
    const root = mode === "self" ? el : scrollParent(el)
    const run = () => {
      let room = el.clientHeight
      if (mode === "below") {
        const top = el.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop
        room = root.clientHeight - top - parseFloat(getComputedStyle(root).paddingBottom || "0")
      }
      const next = fn.current(room, el)
      setFit((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next))
    }
    run()
    const ro = new ResizeObserver(run)
    ro.observe(root)
    return () => ro.disconnect()
  }, [ref, mode, on])
  return fit
}

/** Rows that fit in room, from the fixed height of the head and of one row. */
export const rowsFit = (room: number, head: number, row: number, min: number, max: number) =>
  clamp(Math.floor((room - PAGER_H - PAGER_GAP - head) / row), min, max)

/**
 * The page number lives in the address as ?page=2 (param names another key, for a second list on one page). A number that does not exist shows the last page.
 * size is null until measured. fallback is the page to show when the address has none.
 * When the size changes the first row on screen stays on screen, so the page number moves with it.
 */
export function usePager({ total, size, fallback = 1, param = "page" }: { total: number; size: number | null; fallback?: number; param?: string }) {
  const router = useRouter()
  const path = usePathname()
  const sp = useSearchParams()
  const s = Math.max(1, size ?? FIRST_GUESS)
  const pages = Math.max(1, Math.ceil(total / s))
  const raw = parseInt(sp.get(param) ?? "", 10)
  const explicit = Number.isFinite(raw) && raw >= 1
  const page = clamp(explicit ? raw : fallback, 1, pages)

  const go = useCallback((n: number) => {
    const next = new URLSearchParams(sp.toString())
    if (n <= 1) next.delete(param)
    else next.set(param, String(n))
    const q = next.toString()
    router.replace(q ? `${path}?${q}` : path, { scroll: false })
  }, [router, path, sp, param])

  const last = useRef<number | null>(null)
  useLayoutEffect(() => {
    const prev = last.current
    last.current = size
    if (prev && size && prev !== size && explicit) {
      const n = Math.floor(((raw - 1) * prev) / size) + 1
      if (n !== raw) go(n)
    }
  }, [size, explicit, raw, go])

  const start = (page - 1) * s
  return { page, pages, size: s, start, end: Math.min(total, start + s), go, all: pages === 1 }
}

/** Page numbers to show: all when few, else the first, the last and the ones near the current page. */
function numbers(page: number, pages: number): (number | "gap")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1)
  const keep = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages))
  const out: (number | "gap")[] = []
  let prev = 0
  for (const n of [...keep].sort((a, b) => a - b)) {
    if (n - prev > 1) out.push("gap")
    out.push(n)
    prev = n
  }
  return out
}

/**
 * The bar under a paged list: "1 to 8 of 32" on the left, Previous, numbers and Next on the right.
 * With one page it shows the count only. noun names the list for screen readers ("Keys pages").
 * On phones only the current number shows, so the bar stays in one row of 44px targets.
 * compact: for a narrow pane, Previous and Next show as arrows only.
 * topRef: after a page change on a phone, this element scrolls into view.
 */
export function Pager({ page, pages, start, end, total, onPage, noun, topRef, compact, className }: {
  page: number; pages: number; start: number; end: number; total: number; onPage: (n: number) => void; noun: string; topRef?: React.RefObject<HTMLElement | null>; compact?: boolean; className?: string
}) {
  const to = (n: number) => {
    onPage(n)
    // Scroll only the page body: scrollIntoView would also move the frame around it.
    const el = topRef?.current
    if (el && !isWide()) {
      const root = scrollParent(el)
      requestAnimationFrame(() => root.scrollTo({ top: root.scrollTop + el.getBoundingClientRect().top - root.getBoundingClientRect().top - 16 }))
    }
  }
  const count = total ? `${start + 1} to ${end} of ${total}` : "None"
  return (
    <nav aria-label={`${noun} pages`} className={cn("flex min-h-12 items-center justify-between gap-3", className)}>
      <p className="type-meta whitespace-nowrap text-muted-foreground">{count}</p>
      {pages > 1 && (
        <>
          <p role="status" className="sr-only">Page {page} of {pages}</p>
          <ul className="flex items-center gap-1">
            <li>
              <Button variant="ghost" size="sm" className="max-md:px-3" aria-label="Previous page" disabled={page === 1} onClick={() => to(page - 1)}>
                <ChevronLeft aria-hidden /><span className={cn(compact && "sr-only")}>Previous</span>
              </Button>
            </li>
            {numbers(page, pages).map((n, i) => (
              <li key={n === "gap" ? `g${i}` : n} className={cn(n !== page && "max-md:hidden")}>
                {n === "gap" ? (
                  <span aria-hidden className="type-meta px-1 text-muted-foreground">...</span>
                ) : (
                  <Button
                    variant={n === page ? "outline" : "ghost"}
                    size="sm"
                    aria-current={n === page ? "page" : undefined}
                    aria-label={`Page ${n}`}
                    className="min-w-[29px] px-2 tabular-nums max-md:min-w-11"
                    onClick={() => to(n)}
                  >
                    {n}
                  </Button>
                )}
              </li>
            ))}
            <li>
              <Button variant="ghost" size="sm" className="max-md:px-3" aria-label="Next page" disabled={page === pages} onClick={() => to(page + 1)}>
                <span className={cn(compact && "sr-only")}>Next</span><ChevronRight aria-hidden />
              </Button>
            </li>
          </ul>
        </>
      )}
    </nav>
  )
}
