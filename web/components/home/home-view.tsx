"use client"
import { dueAt } from "@/components/approvals/helpers"
import { requestTitle } from "@/components/approvals/title"
import { Plus } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

import { TryCards } from "./try-cards"
import { requestStatus, StatusBadge, TierBadge } from "@/components/domain/badges"
import { KeyIdentity } from "@/components/domain/key-identity"
import { Painting } from "@/components/art/painting"
import { PageBody, PageHeader, SectionHeading } from "@/components/domain/page"
import { PersonName } from "@/components/domain/people"
import { Stepper } from "@/components/domain/stepper"
import { ToolLogo } from "@/components/domain/tool-logo"
import { When } from "@/components/domain/when"
import { Button } from "@/components/ui/button"
import { SortHead, SortStatus, type SortCol } from "@/components/domain/sort-head"
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table"
import { lastUsedText, tierRank } from "@/components/keys/model"
import { startTour, tourSeen } from "@/components/shell/tour"
import { cn } from "@/lib/utils"
import { ago, emptyDraft, useStore, waitingOn } from "@/lib/store"
import { nextSort, sortRows, type Cell, type SortState } from "@/lib/sort"
import { parseIso } from "@/lib/core/time.ts"
import type { KeyRecord } from "@/lib/types"

/** Not set is the order the list has today. Ascending for dates: oldest first, soonest first. Empty values go last. */
const COLS: SortCol[] = [
  { id: "name", label: "Key", asc: "A to Z", desc: "Z to A" },
  { id: "tier", label: "Risk", asc: "lowest first", desc: "highest first" },
  { id: "status", label: "Status", asc: "A to Z", desc: "Z to A" },
  { id: "used", label: "Last used", asc: "oldest first", desc: "newest first" },
  { id: "expires", label: "Expires", asc: "soonest first", desc: "latest first" },
]
const time = (iso: string): Cell => (iso ? parseIso(iso).getTime() : null)
/** The words the Status badge shows, so the sort follows what the eye reads. Same labels as StatusBadge. */
const STATUS_LABEL: Record<KeyRecord["status"], string> = { active: "Active", paused: "Paused", off: "Turned off", expired: "Expired" }
const sortValue = (k: KeyRecord, c: string): Cell => {
  switch (c) {
    case "name": return k.name
    case "tier": return tierRank(k)
    case "status": return STATUS_LABEL[k.status]
    case "used": return time(k.lastUsedAt)
    case "expires": return time(k.expiresAt)
  }
}

function Section({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <section className="mb-9">
      <SectionHeading className="mt-0 flex items-baseline gap-2">
        {title}
        {count !== undefined && <span className="type-id type-regular text-muted-foreground">{count}</span>}
      </SectionHeading>
      {children}
    </section>
  )
}

const Panel = ({ children }: { children: React.ReactNode }) => (
  <ul className="divide-y overflow-hidden rounded-xl border bg-card shadow-card">{children}</ul>
)

/** The part that needs action (lead) is marked in the risk colour. */
function headline(requests: number, claims: number): { lead?: string; title: string } {
  const n = requests + claims
  if (n === 0) return { title: "Nothing waits on you" }
  if (!claims) return { lead: `${n} ${n === 1 ? "request" : "requests"}`, title: n === 1 ? "waits on your decision" : "wait on your decision" }
  if (!requests) return { lead: `${n} ${n === 1 ? "key" : "keys"}`, title: n === 1 ? "needs an answer from you" : "need an answer from you" }
  return { lead: `${n} items`, title: "wait on you" }
}

export function HomeView() {
  const { state, dispatch } = useStore()
  const router = useRouter()
  useEffect(() => {
    if (tourSeen()) return
    let stop = () => {}
    const wait = setTimeout(() => { stop = startTour() }, 700)
    return () => { clearTimeout(wait); stop() }
  }, [])
  const me = state.viewer
  const w = waitingOn(state, me)
  const mine = state.requests.filter((r) => r.requester === me)
  // The sort lives in this page, not in the address: Home has no list that is worth a link to a sort, and the page file is not ours.
  const [sort, setSort] = useState<SortState>(null)
  const keys = sortRows(state.keys.filter((k) => k.owner === me), sort, sortValue)
  const decisions = [...w.requests, ...w.reviews]
  const waiting = decisions.length + w.claims.length
  const first = state.requests.length === 0
  const head = headline(decisions.length, w.claims.length)

  const waitingSection = waiting > 0 && (
    <Section title="Waiting on you" count={waiting}>
      <Panel>
        {decisions.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
            <ToolLogo tool={r.tool} size={32} />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-x-2"><span className="type-label">{requestTitle(r)}</span><TierBadge tier={r.tier} /></p>
              <p className="type-meta text-muted-foreground">From <PersonName name={r.requester} />, {r.tool}. Answer by <When iso={dueAt(r)} exact /></p>
            </div>
            <Button asChild variant="outline"><Link href={`/approvals?id=${encodeURIComponent(r.id)}`}>{r.status === "emergency_ended" ? "Review" : "Decide"}</Link></Button>
          </li>
        ))}
        {w.claims.map((k) => (
          <li key={k.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
            <div className="min-w-[12rem] flex-1">
              <KeyIdentity keyRecord={k} />
              <p className="type-meta text-muted-foreground">Is this key still yours? {k.lastUsedAt ? `Last used ${ago(state, k.lastUsedAt)}.` : "Not used yet."}</p>
            </div>
            <Button asChild variant="outline"><Link href="/claims">Answer</Link></Button>
          </li>
        ))}
      </Panel>
    </Section>
  )
  const requestsSection = mine.length > 0 && (
    <Section title="Your requests" count={mine.length}>
      <Panel>
        {mine.map((r) => (
          <li key={r.id} className="px-4 py-3.5">
            <p className="flex flex-wrap items-center gap-x-2.5">
              <ToolLogo tool={r.tool} size={28} />
              <Link href={`/approvals?id=${encodeURIComponent(r.id)}`} className="type-label hover:text-primary hover:underline">{(r.granted ?? r.asked).title ?? r.tool}</Link>
              <span className="type-meta text-muted-foreground">{r.tool}</span><TierBadge tier={r.tier} />
              <StatusBadge status={requestStatus(r, state.keys)} who={r.waitingOn || undefined} />
            </p>
            <div className="mt-3"><Stepper request={r} /></div>
          </li>
        ))}
      </Panel>
    </Section>
  )
  const keysSection = keys.length > 0 && (
    <Section title="Your keys" count={keys.length}>
      <SortStatus cols={COLS} sort={sort} />
      <div className="overflow-hidden rounded-xl border bg-card shadow-card">
        <Table>
          <TableHeader>
            <TableRow>
              {COLS.map((c) => (
                <SortHead key={c.id} col={c} sort={sort} onSort={(id) => setSort((s) => nextSort(s, id))} className={cn("px-4", (c.id === "used" || c.id === "expires") && "max-md:hidden")} />
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {keys.map((k) => (
              <TableRow key={k.id}>
                <TableCell><KeyIdentity keyRecord={k} href={`/keys/record?id=${encodeURIComponent(k.id)}`} /></TableCell>
                <TableCell><TierBadge tier={k.tier} /></TableCell>
                <TableCell><StatusBadge status={k.status} /></TableCell>
                <TableCell className="max-md:hidden">{lastUsedText(state, k)}</TableCell>
                <TableCell className="max-md:hidden">{k.expiresAt ? ago(state, k.expiresAt) : "No end date"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Section>
  )

  return (
    <PageBody>
      <div className="relative isolate mb-7 overflow-hidden rounded-xl px-6 pt-16 pb-6 shadow-card md:px-7">
        <Painting name="temeraire" y={0.93} eager motion="drift" className="absolute inset-0 -z-10" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#10182bcc_0%,#10182b8c_42%,#10182b00_82%)]" />
        <PageHeader
          className="mb-0 items-end [&_em]:text-[#ffdcae] [&_h1]:text-white [&_p]:text-white/90"
          title={first ? "Ask for an API key" : head.title}
          lead={first ? undefined : head.lead}
          description={first ? "See who decides, and by when. Try a request below, or write your own." : "Requests that wait on you, what you asked for, and the keys you own."}
          actions={
            <Button
              variant="outline"
              onClick={() => {
                dispatch({ type: "set_draft", draft: emptyDraft(me) })
                router.push("/chat")
              }}
            ><Plus aria-hidden />Request a key</Button>
          }
        />
      </div>
      {first ? (
        <>
          <TryCards title="Four requests to try" />
          {waitingSection}{keysSection}
        </>
      ) : (
        <>
          {waitingSection}{requestsSection}
          <TryCards title="Try another request" compact />
          {keysSection}
        </>
      )}
    </PageBody>
  )
}
