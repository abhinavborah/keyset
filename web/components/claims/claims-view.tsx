"use client"
import { Eye } from "lucide-react"
import { useState } from "react"

import { ClaimCard } from "./claim-card"
import { TierBadge } from "@/components/domain/badges"
import { KeyIdentity } from "@/components/domain/key-identity"
import { EmptyState, PageBody, PageHeader, SearchInput } from "@/components/domain/page"
import { PersonName } from "@/components/domain/people"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { lastUsedText } from "@/components/keys/model"
import { ifOffText } from "@/components/keys/problems"
import { useStore } from "@/lib/store"
import type { KeyRecord } from "@/lib/types"
import { cn } from "@/lib/utils"

const pending = (k: KeyRecord) => k.claim === "waiting" || k.claim === "escalated"
const answered = (k: KeyRecord) => k.claim === "kept" || k.claim === "turned_off"

/** One block per key in the claim round: green answered, amber waits on the viewer, grey waits on someone else. */
function Progress({ marks, done, total }: { marks: ("done" | "mine" | "other")[]; done: number; total: number }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border bg-card px-[26px] py-5 shadow-card">
      <p role="status" className="type-label shrink-0">{done} of {total} answered</p>
      <div className="flex min-w-[200px] flex-1 gap-1" role="img" aria-label={`${done} of ${total} keys answered`}>
        {marks.map((m, i) => (
          <i key={i} className={cn("h-1.5 min-w-1 flex-1 rounded-full", m === "done" ? "bg-ok" : m === "mine" ? "bg-wait-bar" : "bg-border")} />
        ))}
      </div>
      <p className="type-meta flex shrink-0 items-center gap-2 text-muted-foreground"><i aria-hidden className="size-2 rounded-xs bg-wait-bar" />Waits on you</p>
    </div>
  )
}

export function ClaimsView() {
  const { state, dispatch } = useStore()
  const me = state.viewer
  const [done, setDone] = useState<string[]>([])
  const [q, setQ] = useState("")
  const open = state.keys.filter((k) => k.claimWith === me && pending(k) && !done.includes(k.id))
  const doneMine = state.keys.filter((k) => done.includes(k.id))
  const others = state.keys.filter((k) => pending(k) && k.claimWith && k.claimWith !== me)
  const round = state.keys.filter((k) => k.claim !== "not_needed")
  const marks = [
    ...round.filter(answered).map(() => "done" as const),
    ...open.map(() => "mine" as const),
    ...round.filter((k) => pending(k) && !open.includes(k)).map(() => "other" as const),
  ]
  const needle = q.trim().toLowerCase()
  const rows = others.filter((k) => !needle || [k.name, k.tool, k.id, k.claimWith].some((t) => t.toLowerCase().includes(needle)))
  const total = open.length + doneMine.length
  const waitingOnOthers = round.filter((k) => pending(k) && !open.includes(k)).length

  return (
    <PageBody>
      <PageHeader
        title={open.length ? `${open.length} ${open.length === 1 ? "key may be" : "keys may be"} yours` : doneMine.length ? "All your claims are answered" : waitingOnOthers ? `${waitingOnOthers} old ${waitingOnOthers === 1 ? "key waits" : "keys wait"} for an answer` : "Nothing waits on you"}
        description="Keep a key and you become its owner. A key nobody claims in 30 days is paused."
      />
      {round.length > 0 && <Progress marks={marks} done={round.filter(answered).length} total={round.length} />}
      {total > 0 ? (
        <div className="mt-7 grid items-start gap-[18px] lg:grid-cols-2">
          {open.map((k) => <ClaimCard key={k.id} k={k} done={false} onAnswered={() => setDone((d) => [...d, k.id])} />)}
          {doneMine.map((k) => <ClaimCard key={k.id} k={k} done onAnswered={() => {}} />)}
        </div>
      ) : (
        <EmptyState art="hourglass" title="Nothing waits on you" description="Keys that ask you to keep, turn off or hand back show up here." />
      )}
      <section className="mt-9" aria-labelledby="others-h">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="others-h" className="type-label text-[15px]">Waiting on others <span className="type-id type-regular text-muted-foreground">{others.length}</span></h2>
          <SearchInput className="w-full sm:w-[310px]" value={q} onChange={setQ} placeholder="Find a key or person" />
        </div>
        {rows.length === 0 ? (
          <EmptyState title={others.length ? "No key matches" : "No other claims are open"} />
        ) : (
          <div className="overflow-hidden rounded-xl border bg-card shadow-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Key</TableHead><TableHead>Risk</TableHead><TableHead>Asked</TableHead>
                  <TableHead className="max-md:hidden">Last used</TableHead><TableHead className="max-[1359px]:hidden">If turned off</TableHead><TableHead><span className="sr-only">Action</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((k) => (
                  <TableRow key={k.id}>
                    <TableCell><KeyIdentity keyRecord={k} /></TableCell>
                    <TableCell><TierBadge tier={k.tier} /></TableCell>
                    <TableCell><PersonName name={k.claimWith} avatar /></TableCell>
                    <TableCell className="max-md:hidden">{lastUsedText(state, k)}</TableCell>
                    <TableCell className="max-[1359px]:hidden">{k.dependsOn ? ifOffText(k.dependsOn) : "Nothing on record"}</TableCell>
                    <TableCell className="text-right"><Button variant="ghost" size="icon-sm" aria-label={`View as ${k.claimWith}`} title={`View as ${k.claimWith}`} onClick={() => dispatch({ type: "view_as", person: k.claimWith })}><Eye aria-hidden /></Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </PageBody>
  )
}
