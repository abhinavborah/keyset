"use client"
import Link from "next/link"
import { useSearchParams } from "next/navigation"

import { DONE, hoursBetween, span } from "./helpers"
import { RequestDetail } from "./request-detail"
import { StatusBadge, TierBadge } from "@/components/domain/badges"
import { LedgerList, LedgerRow } from "@/components/domain/ledger"
import { EmptyState, PageHeader } from "@/components/domain/page"
import { PersonName } from "@/components/domain/people"
import { Button } from "@/components/ui/button"
import { useStore, waitingOn } from "@/lib/store"
import type { AccessRequest } from "@/lib/types"

const tryPanel = (
  <Button asChild variant="outline">
    <Link href="/home">Open the try panel on Home</Link>
  </Button>
)

type Ctx = { now: string; selected: string }

function Rows({ items, waiting, ctx }: { items: AccessRequest[]; waiting?: boolean; ctx: Ctx }) {
  return (
    <LedgerList className="[&_a:has([aria-current=true])]:bg-selected">
      {items.map((r) => (
        <LedgerRow key={r.id} gutter={<span aria-current={r.id === ctx.selected ? true : undefined}>{r.id}</span>} href={`/approvals?id=${r.id}`}>
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="type-label">{r.tool}</span> <TierBadge tier={r.tier} />
          </p>
          <p className="type-meta text-muted-foreground">
            from <PersonName name={r.requester} />
          </p>
          <p className="type-meta">
            {waiting ? (
              <span className="text-muted-foreground" title={`Since ${r.stageSince.replace("T", " ")}`}>
                Waited <span className="type-id">{span(hoursBetween(ctx.now, r.stageSince))}</span>, target {r.targetTime}
              </span>
            ) : (
              <StatusBadge status={r.status} who={r.waitingOn || undefined} />
            )}
          </p>
        </LedgerRow>
      ))}
    </LedgerList>
  )
}

function Group({ title, items, waiting, empty, ctx }: { title: string; items: AccessRequest[]; waiting?: boolean; empty?: React.ReactNode; ctx: Ctx }) {
  if (!items.length && !empty) return null
  return (
    <section className="mb-7">
      <h2 className="type-section mb-2 flex items-baseline gap-2">
        {title} <span className="type-id type-regular text-muted-foreground">{items.length}</span>
      </h2>
      {items.length ? <Rows items={items} waiting={waiting} ctx={ctx} /> : empty}
    </section>
  )
}

export function ApprovalsView() {
  const id = useSearchParams().get("id") ?? ""
  const { state } = useStore()
  const w = waitingOn(state, state.viewer)
  const mineIds = new Set([...w.requests, ...w.reviews].map((r) => r.id))
  const all = [...state.requests].reverse()
  const mine = all.filter((r) => mineIds.has(r.id))
  const others = all.filter((r) => !mineIds.has(r.id) && !DONE.includes(r.status))
  const decided = all.filter((r) => DONE.includes(r.status))
  const open = all.find((r) => r.id === id)
  const shown = id ? open : (mine[0] ?? all[0])

  const ctx: Ctx = { now: state.now, selected: id ? (shown?.id ?? "") : "" }
  const title = mine.length === 0 ? "Nothing waits on you" : `${mine.length} ${mine.length === 1 ? "request waits" : "requests wait"} on you`

  return (
    <>
      <PageHeader title={title} description="Open a request, check what the key could do, then decide. Each decision is one request." />
      {all.length === 0 ? (
        <EmptyState title="No requests yet" description="Requests that need a decision show up here once someone submits one. Start one from the try panel on Home." action={tryPanel} />
      ) : (
        <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[21rem_minmax(0,1fr)]">
          <nav aria-label="Requests" className={id ? "hidden lg:block" : undefined}>
            <Group
              title="Waiting on you"
              items={mine}
              waiting
              ctx={ctx}
              empty={<EmptyState title="Nothing waits on you" description="Requests and emergency reviews that need you show up here. Try one from Home." action={tryPanel} />}
            />
            <Group title="Waiting on others" items={others} waiting ctx={ctx} />
            <Group title="Decided" items={decided} ctx={ctx} />
          </nav>
          <div className={id ? undefined : "hidden lg:block"}>
            <Button asChild variant="ghost" className="-ml-2 mb-3 lg:hidden">
              <Link href="/approvals">Back to the list</Link>
            </Button>
            {shown ? <RequestDetail r={shown} /> : <EmptyState title="No request with that id" description="It may be from an earlier session. Pick one from the list." />}
          </div>
        </div>
      )}
    </>
  )
}
