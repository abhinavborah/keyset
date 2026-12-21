"use client"
import Link from "next/link"

import { TryPanel } from "./try-panel"
import { StatusBadge, TierBadge } from "@/components/domain/badges"
import { EmptyState, PageHeader } from "@/components/domain/page"
import { LedgerList, LedgerRow } from "@/components/domain/ledger"
import { KeyRef, PersonName } from "@/components/domain/people"
import { StatusTracker } from "@/components/domain/record"
import { Button } from "@/components/ui/button"
import { useStore, waitingOn } from "@/lib/store"

function Section({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="type-section mb-2 flex items-baseline gap-2">
        {title}
        {count !== undefined && <span className="type-id type-regular text-muted-foreground">{count}</span>}
      </h2>
      {children}
    </section>
  )
}

function headline(requests: number, claims: number) {
  const n = requests + claims
  if (n === 0) return "Nothing waits on you"
  if (!claims) return `${n} ${n === 1 ? "request waits" : "requests wait"} on your decision`
  if (!requests) return `${n} ${n === 1 ? "key needs" : "keys need"} an answer from you`
  return `${n} items wait on you`
}

export function HomeView() {
  const { state } = useStore()
  const me = state.viewer
  const w = waitingOn(state, me)
  const mine = state.requests.filter((r) => r.requester === me)
  const keys = state.keys.filter((k) => k.owner === me)
  const decisions = [...w.requests, ...w.reviews]
  return (
    <>
      <PageHeader
        title={headline(decisions.length, w.claims.length)}
        description="Requests that wait on you, what you asked for, and the keys you own."
        actions={<Button asChild><Link href="/chat">Request a key</Link></Button>}
      />
      <TryPanel />

      <Section title="Waiting on you" count={decisions.length + w.claims.length}>
        {decisions.length + w.claims.length === 0 ? (
          <EmptyState title="Nothing is waiting on you" description="Requests, emergency reviews and key claims for you show up here." />
        ) : (
          <LedgerList>
            {decisions.map((r) => (
              <LedgerRow key={r.id} gutter={r.id} href="/approvals" trailing={<span className="type-meta text-muted-foreground">Open in Approvals</span>}>
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="type-label">{r.tool}</span> <TierBadge tier={r.tier} />
                  <span className="text-muted-foreground">from <PersonName name={r.requester} /></span>
                </span>
              </LedgerRow>
            ))}
            {w.claims.map((k) => (
              <LedgerRow key={k.id} gutter={k.id} href="/claims" trailing={<span className="type-meta text-muted-foreground">Open in Claims</span>}>
                <span className="flex flex-wrap items-baseline gap-x-2"><span className="type-label">{k.name}</span> <span className="text-muted-foreground">Is this key still yours?</span></span>
              </LedgerRow>
            ))}
          </LedgerList>
        )}
      </Section>

      <Section title="Your requests" count={mine.length}>
        {mine.length === 0 ? (
          <EmptyState title="No requests yet" description="Ask for a key in Chat with /newkey." action={<Button asChild variant="outline"><Link href="/chat">Open Chat</Link></Button>} />
        ) : (
          <LedgerList>
            {mine.map((r) => (
              <LedgerRow key={r.id} gutter={r.id}>
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span className="type-label">{r.tool}</span> <TierBadge tier={r.tier} />
                  <StatusBadge status={r.status} who={r.waitingOn || undefined} />
                </p>
                <div className="mt-3"><StatusTracker request={r} /></div>
              </LedgerRow>
            ))}
          </LedgerList>
        )}
      </Section>

      <Section title="Your keys" count={keys.length}>
        {keys.length === 0 ? (
          <EmptyState title="You own no keys" />
        ) : (
          <LedgerList>
            {keys.map((k) => (
              <LedgerRow key={k.id} gutter={<KeyRef id={k.id} />} trailing={<StatusBadge status={k.status} />}>
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="type-label">{k.name}</span> <span className="text-muted-foreground">{k.tool}</span> <TierBadge tier={k.tier} />
                </span>
              </LedgerRow>
            ))}
          </LedgerList>
        )}
      </Section>
    </>
  )
}
