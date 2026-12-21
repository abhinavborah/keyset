"use client"
import { Eye } from "lucide-react"
import { Suspense, useEffect, useRef, useState } from "react"

import { ClaimCard } from "./claim-card"
import { TierBadge } from "@/components/domain/badges"
import { KeyIdentity } from "@/components/domain/key-identity"
import { EmptyState, PageBody, PageHeader, SearchInput } from "@/components/domain/page"
import { PersonName } from "@/components/domain/people"
import { Pager, PAGER_GAP, PAGER_H, rowsFit, useFit, usePager } from "@/components/domain/pager"
import { Button } from "@/components/ui/button"
import { SortHead, SortMenu, SortStatus, useSortParams, type SortCol } from "@/components/domain/sort-head"
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table"
import { lastUsedText, tierRank } from "@/components/keys/model"
import { ifOffText } from "@/components/keys/problems"
import { score } from "@/lib/search"
import { sortRows, type Cell } from "@/lib/sort"
import { parseIso } from "@/lib/core/time.ts"
import { useStore } from "@/lib/store"
import type { KeyRecord } from "@/lib/types"
import { cn } from "@/lib/utils"

const pending = (k: KeyRecord) => k.claim === "waiting" || k.claim === "escalated"
const answered = (k: KeyRecord) => k.claim === "kept" || k.claim === "turned_off"

type Mark = "done" | "mine" | "other" | "paused" | "off"
const MARK_CLASS: Record<Mark, string> = { done: "bg-ok", mine: "bg-wait-bar", other: "bg-border", paused: "bg-risk/45", off: "bg-risk" }
const LEGEND: { mark: Mark; label: string }[] = [
  { mark: "mine", label: "Waits on you" },
  { mark: "other", label: "Waits on someone else" },
  { mark: "paused", label: "No answer, paused" },
  { mark: "off", label: "No answer, turned off" },
]

/** One block per old key in the claim round: green answered, amber waits on the viewer, grey waits on someone else, red when the 30 days ended with no answer. */
function Progress({ marks, done, total }: { marks: Mark[]; done: number; total: number }) {
  const count = (m: Mark) => marks.filter((x) => x === m).length
  const ended = count("paused") + count("off")
  return (
    <div data-tour="claims-progress" className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border bg-card px-[26px] py-5 shadow-card">
      <p role="status" className="type-label shrink-0">{done} of {total} answered{ended > 0 && <span className="type-regular text-muted-foreground">, {ended} with no answer</span>}</p>
      <div className="flex min-w-[200px] flex-1 gap-1" role="img" aria-label={`${done} of ${total} keys answered, ${ended} ended with no answer`}>
        {marks.map((m, i) => (
          <i key={i} className={cn("h-1.5 min-w-1 flex-1 rounded-full", MARK_CLASS[m])} />
        ))}
      </div>
      <ul className="type-meta flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
        {LEGEND.filter((l) => count(l.mark) > 0 || l.mark === "mine").map((l) => (
          <li key={l.mark} className="flex items-center gap-2"><i aria-hidden className={cn("size-2 rounded-xs", MARK_CLASS[l.mark])} />{l.label}</li>
        ))}
      </ul>
    </div>
  )
}

/** Cards have no fixed height, so the page size comes from the first card. Gap between cards, in px. */
const CARD_GAP = 18
const MIN_CARDS = 3
/** The table of other claims: header row and one row, in px. */
const HEAD_H = 44
const ROW_H = 63

/** Not set is the order the list has today. Ascending for "Last used" is oldest first. Empty values go last. */
const COLS: SortCol[] = [
  { id: "name", label: "Key", asc: "A to Z", desc: "Z to A" },
  { id: "tier", label: "Risk", asc: "lowest first", desc: "highest first" },
  { id: "asked", label: "Asked", asc: "A to Z", desc: "Z to A" },
  { id: "used", label: "Last used", asc: "oldest first", desc: "newest first" },
  { id: "off", label: "If turned off", asc: "A to Z, none last", desc: "Z to A, none last" },
]
/** Fixed column shares, so a sort or a page never moves a header. Each is the longest content of any page, as a share of the table minimum. Each set adds up to 100. */
const SHARE: Record<string, string> = {
  name: "w-[45.9%] min-[768px]:w-[38%] min-[1360px]:w-[27%]",
  tier: "w-[16%] min-[768px]:w-[13.2%] min-[1360px]:w-[7.2%]",
  asked: "w-[27.3%] min-[768px]:w-[22.6%] min-[1360px]:w-[12.3%]",
  used: "min-[768px]:w-[17.2%] min-[1360px]:w-[9.3%]",
  off: "min-[1360px]:w-[33.3%]",
}
const sortValue = (k: KeyRecord, c: string): Cell => {
  switch (c) {
    case "name": return k.name
    case "tier": return tierRank(k)
    case "asked": return k.claimWith
    case "used": return k.lastUsedAt ? parseIso(k.lastUsedAt).getTime() : null
    case "off": return k.dependsOn ? ifOffText(k.dependsOn) : null
  }
}

/** useSearchParams needs a boundary in a static export, and the page file is not ours. */
export function ClaimsView() {
  return (
    <Suspense fallback={null}>
      <Claims />
    </Suspense>
  )
}

function Claims() {
  const { state, dispatch } = useStore()
  const me = state.viewer
  const [done, setDone] = useState<string[]>([])
  const [q, setQ] = useState("")
  // The table pages on `waiting`, the cards on `page`. A new sort goes back to page 1 of the table only.
  const [sort, sortBy] = useSortParams(COLS, ["waiting"])
  const open = state.keys.filter((k) => k.claimWith === me && pending(k) && !done.includes(k.id))
  const doneMine = state.keys.filter((k) => done.includes(k.id))
  const others = state.keys.filter((k) => pending(k) && k.claimWith && k.claimWith !== me)
  // Old keys only. A handover claim (someone left) has its own 7 days and is not an old key.
  const round = state.keys.filter((k) => k.claim !== "not_needed" && !k.handoverFrom)
  const marks: Mark[] = [
    ...round.filter(answered).map(() => "done" as const),
    ...round.filter((k) => open.includes(k)).map(() => "mine" as const),
    ...round.filter((k) => pending(k) && !open.includes(k)).map(() => "other" as const),
    ...round.filter((k) => k.claim === "no_answer").map((k) => (k.status === "off" ? "off" : "paused") as Mark),
  ]
  const ended = marks.filter((m) => m === "paused" || m === "off").length
  const rows = sortRows(others.filter((k) => score(`${k.name} ${k.tool} ${k.id} ${k.claimWith}`, q) > 0), sort, sortValue)
  // One stable order: an answered card keeps its place, so an answer never moves the list to another page.
  const mine = state.keys.filter((k) => done.includes(k.id) || open.includes(k))
  const total = mine.length
  const gridRef = useRef<HTMLDivElement>(null)
  const fit = useFit(gridRef, "below", (room, el) => {
    const cols = window.innerWidth >= 1024 ? 2 : 1
    const h = el.querySelector("article")?.getBoundingClientRect().height ?? 220
    return Math.max(MIN_CARDS, Math.floor((room - PAGER_H - PAGER_GAP + CARD_GAP) / (h + CARD_GAP)) * cols)
  }, total > 0)
  const pg = usePager({ total, size: fit })
  const shown = mine.slice(pg.start, pg.end)
  // When every card on this page is answered, move on to the next page that still has open cards.
  const advance = shown.length > 0 && shown.every((k) => done.includes(k.id)) && mine.slice(pg.end).some((k) => !done.includes(k.id))
  const { go, page } = pg
  useEffect(() => {
    if (!advance) return
    const t = setTimeout(() => go(page + 1), 1200)
    return () => clearTimeout(t)
  }, [advance, go, page])
  const waitingOnOthers = round.filter((k) => pending(k) && !open.includes(k)).length

  // The table of other claims pages on its own address key, so it never fights the cards for ?page.
  const othersRef = useRef<HTMLDivElement>(null)
  const fitO = useFit(othersRef, "below", (room) => rowsFit(room, HEAD_H + 2, ROW_H, 5, 10), rows.length > 0)
  const pgO = usePager({ total: rows.length, size: fitO, param: "waiting" })

  return (
    <PageBody>
      <PageHeader
        figure={open.length || waitingOnOthers || ended || undefined}
        title={open.length ? (open.length === 1 ? "key may be yours" : "keys may be yours") : doneMine.length ? "All your claims are answered" : waitingOnOthers ? `old ${waitingOnOthers === 1 ? "key waits" : "keys wait"} for an answer` : ended ? `old ${ended === 1 ? "key ended" : "keys ended"} with no answer` : "Nothing waits on you"}
        description="Keep a key and you become its owner. A key nobody claims in 30 days is paused."
      />
      {round.length > 0 && <Progress marks={marks} done={round.filter(answered).length} total={round.length} />}
      {ended === 0 && <p data-tour="claims-clock" className="type-meta mt-3 text-muted-foreground">To see what happens to keys nobody claims, open the clock menu and choose Go to the claim limit.</p>}
      {total > 0 ? (
        <div ref={gridRef} className="mt-7 scroll-mt-4">
          <div className="grid items-start gap-[18px] lg:grid-cols-2">
            {shown.map((k) => <ClaimCard key={k.id} k={k} done={done.includes(k.id)} onAnswered={() => setDone((d) => [...d, k.id])} />)}
          </div>
          {pg.pages > 1 && <Pager {...pg} total={total} onPage={pg.go} noun="Claims" topRef={gridRef} className="mt-3" />}
        </div>
      ) : (
        <EmptyState art="hourglass" title="Nothing waits on you" description="Keys that ask you to keep, turn off or hand back show up here." />
      )}
      <section data-tour="claims-others" className="mt-9" aria-labelledby="others-h">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="others-h" className="type-label text-[15px]">Waiting on others <span className="type-id type-regular text-muted-foreground">{others.length}</span></h2>
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <SearchInput className="w-full sm:w-[310px]" value={q} onChange={(v) => { setQ(v); pgO.go(1) }} placeholder="Find a key or person" />
            <div className="md:hidden"><SortMenu cols={COLS} sort={sort} onSort={sortBy} /></div>
          </div>
        </div>
        <SortStatus cols={COLS} sort={sort} />
        {rows.length === 0 ? (
          <EmptyState title={others.length ? "No key matches" : "No other claims are open"} />
        ) : (
          <div ref={othersRef} className="scroll-mt-4">
          <div className="overflow-hidden rounded-xl border bg-card shadow-card" style={pgO.pages > 1 ? { minHeight: HEAD_H + 2 + pgO.size * ROW_H } : undefined}>
            <Table className="min-w-[564px] table-fixed min-[768px]:min-w-[681px] min-[1360px]:min-w-0">
              <TableHeader>
                <TableRow>
                  {COLS.map((c) => (
                    <SortHead key={c.id} col={c} sort={sort} onSort={sortBy} className={cn("px-4", SHARE[c.id], c.id === "used" && "max-md:hidden", c.id === "off" && "max-[1359px]:hidden")} />
                  ))}
                  <th scope="col" className="type-meta h-11 w-[10.8%] bg-paper px-4 last:rounded-tr-xl min-[768px]:w-[9%] min-[1360px]:w-[10.9%]"><span className="sr-only">Action</span></th>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.slice(pgO.start, pgO.end).map((k) => (
                  <TableRow key={k.id}>
                    <TableCell><KeyIdentity keyRecord={k} /></TableCell>
                    <TableCell><TierBadge tier={k.tier} /></TableCell>
                    <TableCell><PersonName name={k.claimWith} avatar /></TableCell>
                    <TableCell className="max-md:hidden">{lastUsedText(state, k)}</TableCell>
                    <TableCell className="whitespace-normal max-[1359px]:hidden"><span className="line-clamp-2">{k.dependsOn ? ifOffText(k.dependsOn) : "Nothing on record"}</span></TableCell>
                    <TableCell className="text-right"><Button variant="ghost" size="sm" className="max-md:min-h-11 max-md:min-w-11" aria-label={`View as ${k.claimWith}`} title={`View as ${k.claimWith}`} onClick={() => dispatch({ type: "view_as", person: k.claimWith })}><Eye aria-hidden /><span aria-hidden className="max-[1359px]:sr-only">View</span></Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Pager {...pgO} total={rows.length} onPage={pgO.go} noun="Other claims" topRef={othersRef} className="mt-3" />
          </div>
        )}
      </section>
    </PageBody>
  )
}
