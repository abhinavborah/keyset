"use client"
import { ArrowRight, Check, Clock, Zap } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { TierBadge } from "@/components/domain/badges"
import { SectionHeading } from "@/components/domain/page"
import { PersonAvatar } from "@/components/domain/person"
import { ToolLogo } from "@/components/domain/tool-logo"
import { Button } from "@/components/ui/button"
import { people, presets, previewRequest, useStore } from "@/lib/store"
import type { Preset } from "@/lib/types"

const isPerson = (name: string) => people.some((p) => p.name === name)

/** Who decides, read from the same preview the request form shows. */
function useDeciders(p: Preset) {
  const { state } = useStore()
  const pv = previewRequest(state, p.draft)
  const tier = pv.tier
  if (pv.decider === "Auto-approve") return { icon: <Zap aria-hidden size={15} strokeWidth={1.75} />, label: "Approved at once", names: [] as string[] }
  if (tier?.startsWith("Emergency")) return { icon: <Clock aria-hidden size={15} strokeWidth={1.75} />, label: `Live for ${p.draft.duration}`, names: [] as string[] }
  const keyOwner = pv.duplicates.find((k) => k.owner)?.owner
  if (keyOwner) return { icon: null, label: `${keyOwner} answers`, names: [keyOwner], tier }
  const names = [pv.decider, pv.thenSecurity].filter(isPerson)
  const label = names.length > 1 ? "Two people decide" : `${names[0] ?? "A named person"} decides`
  return { icon: null, label, names, tier }
}

function Decider({ p }: { p: Preset }) {
  const d = useDeciders(p)
  return (
    <span className="flex min-w-0 items-center gap-2" title={d.names.join(" and ") || undefined}>
      {d.icon ?? <span className="flex -space-x-1.5">{d.names.map((n) => <PersonAvatar key={n} name={n} size={24} />)}</span>}
      <span className="truncate">{d.label}</span>
    </span>
  )
}

export function useTry(p: Preset) {
  const { dispatch } = useStore()
  const router = useRouter()
  return () => {
    dispatch({ type: "view_as", person: p.draft.requester })
    dispatch({ type: "set_draft", draft: p.draft })
    router.push("/chat")
  }
}

function Tier({ p }: { p: Preset }) {
  const { state } = useStore()
  const t = previewRequest(state, p.draft).tier
  return t ? <TierBadge tier={t} /> : null
}

function FullCard({ p }: { p: Preset }) {
  const go = useTry(p)
  const sent = useStore().state.requests.some((r) => r.presetId === p.id)
  return (
    <button type="button" onClick={go} className="lift group flex flex-col gap-3 rounded-xl border bg-card p-5 text-left shadow-card hover:border-input focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
      <span className="flex items-start justify-between gap-3">
        <ToolLogo tool={p.draft.tool} size={40} />
        <Tier p={p} />
      </span>
      <span>
        <span className="type-section block">{p.title}</span>
        <span className="mt-1 block text-muted-foreground">{p.summary}</span>
      </span>
      <span className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t pt-3.5">
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5">
          <PersonAvatar name={p.draft.requester} size={24} />
          <span className="truncate">{p.draft.requester}</span>
          <ArrowRight aria-hidden size={14} strokeWidth={1.75} className="shrink-0 text-muted-foreground" />
          <Decider p={p} />
        </span>
        {sent ? <span className="type-label flex items-center gap-1 text-ok"><Check aria-hidden size={14} strokeWidth={1.75} />Sent</span> : <span className="type-label flex shrink-0 items-center gap-1 text-primary">Try it<ArrowRight aria-hidden size={14} strokeWidth={1.75} className="transition-transform duration-200 group-hover:translate-x-1" /></span>}
      </span>
    </button>
  )
}

function CompactItem({ p }: { p: Preset }) {
  const go = useTry(p)
  const sent = useStore().state.requests.some((r) => r.presetId === p.id)
  return (
    <button type="button" onClick={go} className="motion-state flex min-h-11 items-center gap-2.5 rounded-xl border bg-card px-3 py-2 text-left shadow-control hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
      <ToolLogo tool={p.draft.tool} size={24} />
      <span className="min-w-0 flex-1">
        <span className="type-label block truncate">{p.title}</span>
        <span className="type-meta block truncate text-muted-foreground">As {p.draft.requester}</span>
      </span>
      {sent && <span className="type-label type-meta flex items-center gap-1 text-ok"><Check aria-hidden size={13} strokeWidth={1.75} />Sent</span>}
    </button>
  )
}

/** The four hard cases. Each card starts the request as that person with the form filled in. Can be hidden. */
export function TryCards({ title, compact }: { title: string; compact?: boolean }) {
  const [open, setOpen] = useState(true)
  if (!open || !presets.length) return null
  return (
    <section aria-labelledby="try-h" className="mb-8">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <SectionHeading className="mt-0 mb-0"><span id="try-h">{title}</span></SectionHeading>
        <span className="flex items-center gap-3">
          {!compact && <span className="type-meta text-muted-foreground">Made-up data. It stays in your browser.</span>}
          <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>Hide</Button>
        </span>
      </div>
      <div className={compact ? "stagger grid grid-cols-[minmax(0,1fr)] gap-2.5 sm:grid-cols-2 xl:grid-cols-4" : "stagger grid grid-cols-[minmax(0,1fr)] gap-[18px] md:grid-cols-2"}>
        {presets.map((p, i) => <div key={p.id} data-tour={i === 0 ? "sample" : undefined} className="grid">{compact ? <CompactItem p={p} /> : <FullCard p={p} />}</div>)}
      </div>
    </section>
  )
}
