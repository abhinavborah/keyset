"use client"
import Link from "next/link"

import { TryPanel } from "./try-panel"
import { StatusBadge, TierBadge } from "@/components/domain/badges"
import { PageHeader } from "@/components/domain/page"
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

/** The part that needs action (lead) is marked in the risk colour. */
function headline(requests: number, claims: number): { lead?: string; title: string } {
  const n = requests + claims
  if (n === 0) return { title: "Nothing waits on you" }
  if (!claims) return { lead: `${n} ${n === 1 ? "request" : "requests"}`, title: n === 1 ? "waits on your decision" : "wait on your decision" }
  if (!requests) return { lead: `${n} ${n === 1 ? "key" : "keys"}`, title: n === 1 ? "needs an answer from you" : "need an answer from you" }
  return { lead: `${n} items`, title: "wait on you" }
}

export function HomeView() {
  const { state } = useStore()
  const me = state.viewer
  const w = waitingOn(state, me)
  const mine = state.requests.filter((r) => r.requester === me)
  const keys = state.keys.filter((k) => k.owner === me)
  const decisions = [...w.requests, ...w.reviews]
  const waiting = decisions.length + w.claims.length
  const first = state.requests.length === 0
  const head = headline(decisions.length, w.claims.length)

  const waitingSection = waiting > 0 && (
    <Section title="Waiting on you" count={waiting}>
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
    </Section>
  )
  const requestsSection = mine.length > 0 && (
    <Section title="Your requests" count={mine.length}>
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
    </Section>
  )
  const keysSection = keys.length > 0 && (
    <Section title="Your keys" count={keys.length}>
      <LedgerList>
        {keys.map((k) => (
          <LedgerRow key={k.id} gutter={<KeyRef id={k.id} />} trailing={<StatusBadge status={k.status} />}>
            <span className="flex flex-wrap items-baseline gap-x-2">
              <span className="type-label">{k.name}</span> <span className="text-muted-foreground">{k.tool}</span> <TierBadge tier={k.tier} />
            </span>
          </LedgerRow>
        ))}
      </LedgerList>
    </Section>
  )

  return (
    <>
      <PageHeader
        title={first ? "Ask for an API key. A named person decides." : head.title}
        lead={first ? undefined : head.lead}
        description={
          first
            ? "Say what access you need. The app shows what the key could do, who decides and by when. This prototype uses made-up data that stays in your browser."
            : "Requests that wait on you, what you asked for, and the keys you own."
        }
        actions={<Button asChild><Link href="/chat">Request a key</Link></Button>}
      />
      {first ? (
        <>
          <TryPanel title="Start with one of these 4 requests" />
          {waitingSection}{keysSection}
        </>
      ) : (
        <>
          {waitingSection}{requestsSection}{keysSection}
          <TryPanel title="4 requests to try" />
        </>
      )}
    </>
  )
}
