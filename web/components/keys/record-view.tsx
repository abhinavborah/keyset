"use client"
import { useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { allowed, tierWhy, unusedDays, when } from "./model"
import { When } from "./when"
import { SetOwnerDialog } from "./set-owner-dialog"
import { StatusBadge, TierBadge } from "@/components/domain/badges"
import { LedgerList, LedgerRow } from "@/components/domain/ledger"
import { EmptyState } from "@/components/domain/page"
import { KeyRef, PersonName } from "@/components/domain/people"
import { HistoryList } from "@/components/domain/record"
import { ScopeList } from "@/components/domain/scope"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { people, useStore } from "@/lib/store"
import type { AppState, KeyRecord } from "@/lib/types"

/** Why the core refuses to turn this key off, in plain words. Only called after the core said no. */
function refusal(state: AppState, k: KeyRecord): string {
  if (!people.some((p) => allowed(state, { type: "set_owner", keyId: k.id, owner: p.name })))
    return `Only the owner, a ${k.tool} admin or security can change this key. Use Viewing as in the top bar to switch.`
  if (!k.owner && k.dependsOn) return `Something depends on it: ${k.dependsOn}. A key with no owner cannot be turned off while that is true.`
  if (!k.owner && unusedDays(state, k) <= 7) return `It was used ${when(state, k.lastUsedAt)}, so it is still in use. A key with no owner cannot be turned off while in use.`
  return "The key is already off."
}

export function RecordView() {
  const { state, dispatch } = useStore()
  const id = useSearchParams().get("id") ?? ""
  const k = state.keys.find((x) => x.id === id)
  const [confirm, setConfirm] = useState(false)
  const [ownerOpen, setOwnerOpen] = useState(false)

  if (!k) {
    return (
      <EmptyState
        title={id ? `No key with the id ${id}` : "No key id given"}
        description="The id may be mistyped, or the key is not in this list."
        action={<Button asChild variant="outline"><Link href="/keys">Back to all keys</Link></Button>}
      />
    )
  }

  const paused = !k.owner && k.status === "active"
  const canOff = allowed(state, { type: "turn_off_key", keyId: k.id })
  const canOn = allowed(state, { type: "turn_on_key", keyId: k.id })
  const canOwn = people.some((p) => allowed(state, { type: "set_owner", keyId: k.id, owner: p.name }))
  const dups = [...state.keys.filter((o) => o.id === k.duplicateOf), ...state.keys.filter((o) => o.duplicateOf === k.id)]
  const ended = k.status === "off" || k.status === "expired"
  const creator = k.creatorStatus === "left"

  const facts: [string, React.ReactNode][] = [
    ["Tool", `${k.tool}, ${k.target}`],
    ["Status", <StatusBadge key="s" status={k.status} />],
    ["Owner", <PersonName key="o" name={k.owner} empty="No owner" emptyAlert />],
    ["Fallback", <PersonName key="f" name={k.fallbackOwner} empty="No fallback owner" />],
    ["Purpose", k.purpose || <span className="text-muted-foreground">No purpose on record</span>],
    ["Can do", <ScopeList key="c" scopes={k.scopes} sensitivity={k.sensitivity} />],
    ["Tier", <div key="t" className="space-y-1"><TierBadge tier={k.tier} long /><p className="text-muted-foreground">{tierWhy(k)}</p></div>],
    ["Created by", <span key="cb"><PersonName name={k.createdBy} className="inline-flex" />{creator ? <span className="text-noowner">, has left Kestrel</span> : ""}, <When iso={k.createdAt} /></span>],
    ["Last used", k.lastUsedAt ? <When key="l" iso={k.lastUsedAt} /> : "Never"],
    ["Expires", k.expiresAt ? <When key="e" iso={k.expiresAt} /> : "No end date"],
    ["Depends on", k.dependsOn || <span className="text-muted-foreground">Nothing on record</span>],
    [
      "Duplicates",
      dups.length ? <div key="d" className="space-y-1">{dups.map((d) => <p key={d.id}><KeyRef id={d.id} name={d.name} /></p>)}</div> : <span className="text-muted-foreground">None</span>,
    ],
  ]

  return (
    <>
      <header className="mb-6 grid gap-x-4 gap-y-1 md:grid-cols-[var(--gutter)_minmax(0,1fr)] md:items-baseline">
        <p className="type-id text-muted-foreground">{k.id}</p>
        <div className="min-w-0">
          <Link href="/keys" className="type-meta -ml-2 mb-1 inline-flex min-h-11 items-center rounded-control px-2 text-muted-foreground hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring md:min-h-8"><span aria-hidden>&lsaquo;&nbsp;</span>All keys</Link>
          <h1 className="type-title break-words">{k.name}</h1>
        </div>
      </header>

      {!ended && (
        <section aria-label="Actions" className="mb-6 md:pl-[calc(var(--gutter)+1rem)]">
          <div className="flex flex-wrap gap-2">
            {canOwn && <Button variant={k.owner ? "outline" : "default"} onClick={() => setOwnerOpen(true)}>{k.owner ? "Change owner" : "Set owner"}</Button>}
            {canOn && <Button variant="outline" onClick={() => dispatch({ type: "turn_on_key", keyId: k.id })}>Turn key back on</Button>}
            {canOff && <Button variant="destructive" onClick={() => setConfirm(true)}>{paused ? "Pause key for 14 days" : "Turn off key"}</Button>}
          </div>
          {!canOff && (
            <p className="type-meta mt-2 max-w-[62ch] text-muted-foreground" role="status">
              Cannot turn off. {refusal(state, k)}{!k.owner && canOwn ? " Set an owner first." : ""}
            </p>
          )}
          {paused === false && k.status === "paused" && <p className="type-meta mt-2 text-muted-foreground">Paused. It is turned off after 14 days unless someone turns it back on.</p>}
          {!k.owner && k.status === "active" && canOff && <p className="type-meta mt-2 max-w-[62ch] text-muted-foreground">With no owner, the key is paused for 14 days, then turned off. It can be turned back on.</p>}
        </section>
      )}

      <LedgerList className="mb-8">
        {facts.map(([label, value]) => (
          <LedgerRow key={label} gutter={label}><div className="break-words">{value}</div></LedgerRow>
        ))}
      </LedgerList>

      <h2 className="type-section mb-2">History</h2>
      <HistoryList events={k.history} />

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="type-section">{paused ? `Pause ${k.name}?` : `Turn off ${k.name}?`}</DialogTitle>
            <DialogDescription>
              {k.dependsOn ? `This stops: ${k.dependsOn}.` : "Nothing on record depends on this key."}{" "}
              {paused ? "It has no owner, so it is paused for 14 days, then turned off. You can turn it back on." : "This key is turned off now."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(false)}>Keep it on</Button>
            <Button variant="destructive" onClick={() => { dispatch({ type: "turn_off_key", keyId: k.id }); setConfirm(false) }}>{paused ? "Pause key" : "Turn off key"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <SetOwnerDialog keyRecord={k} open={ownerOpen} onOpenChange={setOwnerOpen} />
    </>
  )
}
