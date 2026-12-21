"use client"
import Link from "next/link"

import { TryPanel } from "./try-panel"
import { StatusBadge, TierBadge } from "@/components/domain/badges"
import { EmptyState, PageHeader } from "@/components/domain/page"
import { KeyRef, PersonName } from "@/components/domain/people"
import { StatusTracker } from "@/components/domain/record"
import { Button } from "@/components/ui/button"
import { ago, useStore, waitingOn } from "@/lib/store"

function Section({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <section className="mb-7">
      <h2 className="mb-2 flex items-center gap-2 type-strong">
        {title}
        {count !== undefined && <span className="rounded-chip bg-muted px-1.5 type-meta type-label text-muted-foreground tabular-nums">{count}</span>}
      </h2>
      {children}
    </section>
  )
}

export function HomeView() {
  const { state } = useStore()
  const me = state.viewer
  const w = waitingOn(state, me)
  const mine = state.requests.filter((r) => r.requester === me)
  const keys = state.keys.filter((k) => k.owner === me)
  const waiting = w.requests.length + w.reviews.length
  return (
    <>
      <PageHeader
        title={`Hello, ${me.split(" ")[0]}`}
        description="What needs you, what you asked for, and the keys you own."
        actions={<Button asChild><Link href="/chat">Request a key</Link></Button>}
      />
      <TryPanel />

      <Section title="Waiting on you" count={waiting + w.claims.length}>
        {waiting + w.claims.length === 0 ? (
          <EmptyState title="Nothing is waiting on you" description="Requests, emergency reviews and key claims for you show up here." />
        ) : (
          <ul className="divide-y rounded-panel border">
            {[...w.requests, ...w.reviews].map((r) => (
              <li key={r.id}>
                <Link href="/approvals" className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 hover:bg-muted/60">
                  <span className="type-id type-meta text-muted-foreground">{r.id}</span>
                  <span className="type-label">{r.tool}</span>
                  <TierBadge tier={r.tier} short />
                  <span className="min-w-0 flex-1 truncate text-muted-foreground">From <PersonName name={r.requester} /></span>
                  <span className="type-meta text-muted-foreground">Open in Approvals</span>
                </Link>
              </li>
            ))}
            {w.claims.map((k) => (
              <li key={k.id}>
                <Link href="/claims" className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 hover:bg-muted/60">
                  <span className="type-id type-meta text-muted-foreground">{k.id}</span>
                  <span className="type-label">{k.name}</span>
                  <span className="min-w-0 flex-1 truncate text-muted-foreground">Is this key still yours?</span>
                  <span className="type-meta text-muted-foreground">Open in Claims</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Your requests" count={mine.length}>
        {mine.length === 0 ? (
          <EmptyState title="No requests yet" description="Ask for a key in Chat with /newkey." action={<Button asChild variant="outline" size="sm"><Link href="/chat">Open Chat</Link></Button>} />
        ) : (
          <ul className="divide-y rounded-panel border">
            {mine.map((r) => (
              <li key={r.id} className="space-y-3 px-3 py-3">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="type-id type-meta text-muted-foreground">{r.id}</span>
                  <span className="type-label">{r.tool}</span>
                  <TierBadge tier={r.tier} short />
                  <StatusBadge status={r.status} />
                  <span className="ml-auto type-meta text-muted-foreground">Sent {ago(state, r.submittedAt)}</span>
                </div>
                <StatusTracker request={r} />
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Your keys" count={keys.length}>
        {keys.length === 0 ? (
          <EmptyState title="You own no keys" />
        ) : (
          <ul className="divide-y rounded-panel border">
            {keys.map((k) => (
              <li key={k.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5">
                <KeyRef id={k.id} name={k.name} />
                <span className="text-muted-foreground">{k.tool}</span>
                <TierBadge tier={k.tier} short />
                <span className="ml-auto"><StatusBadge status={k.status} /></span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  )
}
