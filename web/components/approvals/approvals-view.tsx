"use client"
import { Clock, Undo2 } from "lucide-react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useRef, useState } from "react"

import { atText, DONE, dueAt, leftLabel } from "./helpers"
import { RequestDetail } from "./request-detail"
import { rowTitle } from "./title"
import { requestStatus, StatusBadge, TierBadge } from "@/components/domain/badges"
import { CountTabs, EmptyState, SplitPage } from "@/components/domain/page"
import { cn } from "@/lib/utils"
import { useIsMobile } from "@/hooks/use-mobile"
import { Pager, PAGER_H, useFit, usePager } from "@/components/domain/pager"
import { PersonAvatar } from "@/components/domain/person"
import { ToolLogo } from "@/components/domain/tool-logo"
import { Button } from "@/components/ui/button"
import { useTry } from "@/components/home/try-cards"
import { presets, useStore, waitingOn } from "@/lib/store"
import type { AccessRequest } from "@/lib/types"

type Tab = "mine" | "waiting" | "decided"

/** Row height to use before a row exists, the gap between rows, and the space around the list (mt-3 and pb-3). */
const ROW_GUESS = 68
const ROW_GAP = 4
const LIST_PAD = 24
const MIN_ROWS = 3

function Row({ r, selected, waiting }: { r: AccessRequest; selected: boolean; waiting: boolean }) {
  const { state } = useStore()
  return (
    <Link
      href={`/approvals?id=${r.id}`}
      aria-current={selected ? "true" : undefined}
      className="motion-state flex min-h-11 min-w-0 items-start gap-3 rounded-xl p-3 hover:bg-muted aria-[current=true]:bg-selected has-[:focus-visible]:outline-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <ToolLogo tool={r.tool} size={36} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="type-label min-w-0 flex-1 truncate">{rowTitle(r)}</span>
          <TierBadge tier={r.tier} />
        </span>
        <span className="type-meta mt-1.5 flex items-center justify-between gap-2 text-muted-foreground">
          <span className="flex min-w-0 items-center gap-1.5">
            <PersonAvatar name={r.requester} size={18} />
            <span className="truncate">{r.requester}</span>
          </span>
          {waiting ? (
            <span className="inline-flex shrink-0 items-center gap-1" title={`Due ${atText(state.now, dueAt(r))}`}>
              <Clock aria-hidden size={13} strokeWidth={1.75} />
              {leftLabel(state.now, r)}
            </span>
          ) : (
            <StatusBadge status={requestStatus(r, state.keys)} />
          )}
        </span>
      </span>
    </Link>
  )
}

/** The same sample as the Home card "Admin on the whole org": Lucas asks, then the decider screen is one switch away. */
function TrySample() {
  const sample = presets.find((p) => p.id === "R-002")!
  const go = useTry(sample)
  return <Button variant="outline" onClick={go} data-tour="appr-try" className="h-auto max-w-full py-2 whitespace-normal text-left">Try a sample: Lucas asks for admin on the whole GitHub org</Button>
}

export function ApprovalsView() {
  const id = useSearchParams().get("id") ?? ""
  const router = useRouter()
  const { state } = useStore()
  const [chosen, setChosen] = useState<Tab | null>(null)
  const [pin, setPin] = useState({ viewer: "", id: "" })

  const w = waitingOn(state, state.viewer)
  const mineIds = new Set([...w.requests, ...w.reviews].map((r) => r.id))
  const all = [...state.requests].reverse()
  const lists: Record<Tab, AccessRequest[]> = {
    mine: all.filter((r) => mineIds.has(r.id)),
    waiting: all.filter((r) => !mineIds.has(r.id) && !DONE.includes(r.status)),
    decided: all.filter((r) => DONE.includes(r.status)),
  }
  // With no id the first request opens by itself and stays open after the decision, so its result shows. A new viewer starts again.
  const kept = id || (pin.viewer === state.viewer ? pin.id : "")
  const open = all.find((r) => r.id === kept)
  const openTab = (Object.keys(lists) as Tab[]).find((t) => lists[t].some((r) => r.id === kept))
  // The tab follows the open request, so a link from Chat or a decision never leaves the request hidden.
  const tab: Tab = chosen && (!openTab || openTab === chosen) ? chosen : (openTab ?? chosen ?? (lists.mine.length ? "mine" : lists.waiting.length ? "waiting" : "mine"))
  const items = lists[tab]
  // On a phone a request that opened by itself stays behind the list: showDetail is false.
  const shown = id ? open : (open ?? items[0])
  if (!id && shown && (pin.id !== shown.id || pin.viewer !== state.viewer)) setPin({ viewer: state.viewer, id: shown.id })

  // The list pages only when it is longer than its panel. The page holding the open request shows, unless the address names one.
  const boxRef = useRef<HTMLDivElement>(null)
  const fit = useFit(boxRef, "self", (room, el) => {
    const step = (el.querySelector<HTMLElement>('a[href^="/approvals?id"]')?.getBoundingClientRect().height ?? ROW_GUESS) + ROW_GAP
    const free = room - LIST_PAD + ROW_GAP
    return { all: Math.floor(free / step), paged: Math.max(MIN_ROWS, Math.floor((free - PAGER_H) / step)) }
  }, items.length > 0)
  const size = fit && (items.length <= fit.all ? Math.max(1, items.length) : fit.paged)
  const at = shown ? items.findIndex((r) => r.id === shown.id) : -1
  const pg = usePager({ total: items.length, size, fallback: at >= 0 ? Math.floor(at / Math.max(1, size ?? 6)) + 1 : 1 })

  const empties: Record<Tab, { art: "stamp" | "hourglass" | "mailbox"; title: string; description: string; action?: React.ReactNode }> = {
    mine: { art: "stamp", title: "Nothing waits on you", description: "Requests and emergency reviews that need you show up here.", action: <TrySample /> },
    waiting: { art: "hourglass", title: "Nothing waits on others", description: "Requests that wait on someone else show up here, with the time left.", action: <Button asChild variant="outline"><Link href="/home" data-tour="appr-try">Try a request from Home</Link></Button> },
    decided: { art: "mailbox", title: "Nothing decided yet", description: "Approved, declined and reviewed requests stay here for the record.", action: tab === "decided" && lists.mine.length ? <Button variant="outline" onClick={() => setChosen("mine")}>Go to requests for you</Button> : undefined },
  }
  const e = empties[tab]
  // One layout for every tab: on wide screens the empty state sits in the detail pane, on phones in the list.
  const phone = useIsMobile()
  const empty = <EmptyState art={e.art} title={e.title} description={e.description} action={e.action} className="my-auto pb-[12vh]" />

  const list = (
    <>
      <div data-tour="appr-tabs" className="px-5 pt-6 md:pt-[26px]">
        <h1 className="type-title mb-4">Approvals</h1>
        <CountTabs
          value={tab}
          onChange={(v) => { setChosen(v as Tab); setPin({ viewer: "", id: "" }); if (id) router.push("/approvals"); else pg.go(1) }}
          items={[
            { value: "mine", label: "For you", count: lists.mine.length },
            { value: "waiting", label: "Waiting", count: lists.waiting.length },
            { value: "decided", label: "Decided" },
          ]}
        />
      </div>
      <div ref={boxRef} className="flex min-h-0 flex-1 flex-col">
        <nav aria-label="Requests" data-tour={items.length || !phone ? undefined : "appr-empty"} className={cn("mt-3 min-h-0 flex-1 overflow-y-auto px-3 pb-3", !items.length && phone && "flex flex-col")}>
          {items.length ? (
            <div data-tour="appr-rows" className="grid gap-1">
              {items.slice(pg.start, pg.end).map((r) => <Row key={r.id} r={r} selected={r.id === shown?.id} waiting={tab !== "decided"} />)}
            </div>
          ) : (
            phone ? empty : <p className="type-meta px-2 py-3 text-muted-foreground">No requests here.</p>
          )}
        </nav>
        {pg.pages > 1 && <Pager {...pg} total={items.length} onPage={pg.go} noun="Requests" compact className="px-5" />}
      </div>
      {tab !== "decided" && items.length > 0 && (
        <p className="type-meta flex items-start gap-2.5 border-t px-5 py-4 pb-4 text-muted-foreground">
          <Undo2 aria-hidden size={15} strokeWidth={1.75} className="mt-0.5 shrink-0" />
          <span>If nobody answers by the time limit, the request moves to the backup.</span>
        </p>
      )}
    </>
  )

  const detail = shown ? (
    <RequestDetail key={shown.id} r={shown} />
  ) : id ? (
    <EmptyState art="stamp" title="No request with that id" description="It may be from an earlier session. Pick one from the list." />
  ) : phone ? null : (
    <div data-tour="appr-empty" className="flex min-h-0 flex-1 flex-col overflow-y-auto">{empty}</div>
  )

  return <SplitPage list={list} detail={detail} showDetail={!!id} listWidth={320} onBack={() => router.push("/approvals")} />
}
