"use client"
import { ChevronRight } from "lucide-react"
import Link from "next/link"

import { Heading } from "./parts"
import { KeyIdentity } from "@/components/domain/key-identity"
import { PersonName } from "@/components/domain/people"
import { RiskMark } from "@/components/domain/badges"
import { When } from "@/components/domain/when"
import { ago, useStore } from "@/lib/store"
import type { AccessRequest, KeyRecord } from "@/lib/types"

const dupsOf = (keys: KeyRecord[], r: AccessRequest) => r.duplicateOf.map((id) => keys.find((k) => k.id === id)).filter((k) => !!k)

/** The duplicate flag and the reason for a new key. Open, above the choice, because they decide it. */
export function DuplicateFlag({ r }: { r: AccessRequest }) {
  const { state } = useStore()
  const dups = dupsOf(state.keys, r)
  if (!dups.length) return null
  return (
    <section aria-label="Duplicate key" className="grid gap-2.5 rounded-xl border border-wait/40 bg-wait-bg/50 px-5 py-3.5">
      <Heading>{dups.length === 1 ? "A key already does this" : `${dups.length} keys already do this`}</Heading>
      {r.tier === "1" && <p className="type-read text-muted-foreground">This is low risk, so it would be ready at once. A person decides because the same key exists.</p>}
      {dups.map((k) => (
        <div key={k.id} className="flex flex-wrap items-center justify-between gap-2">
          <KeyIdentity keyRecord={k} href={`/keys/record?id=${encodeURIComponent(k.id)}`} />
          <span className="type-meta flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
            <span className="flex items-center gap-1.5">owner <PersonName name={k.owner} empty="no one" emptyAlert /></span>
            <span>{k.lastUsedAt ? `last used ${ago(state, k.lastUsedAt)}` : "not used yet"}</span>
            <RiskMark risk="duplicate" />
          </span>
        </div>
      ))}
      {r.newKeyReason && <p><span className="type-label">Why a new key:</span> {r.newKeyReason}</p>}
    </section>
  )
}

/** What the decider can also check: keys the requester has on this tool, and the history. Collapsed. */
export function Context({ r }: { r: AccessRequest }) {
  const { state } = useStore()
  const dups = dupsOf(state.keys, r)
  const theirs = state.keys.filter((k) => k.tool === r.tool && k.id !== r.issuedKeyId && !dups.some((d) => d.id === k.id) && (k.owner === r.requester || (!k.owner && k.createdBy === r.requester)))
  const bits = [`${theirs.length + dups.length} ${theirs.length + dups.length === 1 ? "key" : "keys"} on ${r.tool}`, dups.length ? `${dups.length} ${dups.length === 1 ? "duplicate" : "duplicates"}` : "", `${r.history.length} in history`].filter(Boolean)
  return (
    <details className="group rounded-xl border bg-card shadow-card">
      <summary className="motion-state flex min-h-11 cursor-pointer list-none items-center gap-2.5 rounded-xl px-4 py-3 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        <ChevronRight aria-hidden size={16} strokeWidth={1.75} className="motion-state text-muted-foreground group-open:rotate-90" />
        <span className="type-label">Context for this decision</span>
        <span className="type-meta text-muted-foreground">{bits.join(", ")}</span>
      </summary>
      <div className="grid gap-5 border-t px-4 py-4">
        <section className="grid gap-2.5">
          <Heading>Keys {r.requester.split(" ")[0]} has on {r.tool}</Heading>
          {theirs.length ? (
            theirs.slice(0, 4).map((k) => (
              <div key={k.id} className="flex flex-wrap items-center justify-between gap-2">
                <KeyIdentity keyRecord={k} href={`/keys/record?id=${encodeURIComponent(k.id)}`} />
                <span className="type-meta text-muted-foreground">{k.lastUsedAt ? `last used ${ago(state, k.lastUsedAt)}` : "not used yet"}</span>
              </div>
            ))
          ) : (
            <p className="text-muted-foreground">No other keys on this tool.</p>
          )}
          {theirs.length > 4 && <Link href="/keys" className="type-meta text-primary hover:underline">and {theirs.length - 4} more in Keys</Link>}
        </section>
        <section className="grid gap-2.5">
          <Heading>History</Heading>
          {r.history.length ? (
            <ul className="grid gap-2">
              {[...r.history].reverse().map((e, i) => (
                <li key={i} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-3">
                  <span className="text-muted-foreground"><When iso={e.at} /></span>
                  <span>{e.text} <span className="type-meta text-muted-foreground">{e.actor}</span></span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">No history yet.</p>
          )}
        </section>
      </div>
    </details>
  )
}
