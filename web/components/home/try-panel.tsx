"use client"
import { ArrowRight } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { LedgerList } from "@/components/domain/ledger"
import { PersonName } from "@/components/domain/people"
import { Button } from "@/components/ui/button"
import { presets, useStore } from "@/lib/store"

/** The hard cases as ledger rows. Each one sets the draft, switches the viewer and opens chat. */
export function TryPanel() {
  const { dispatch } = useStore()
  const router = useRouter()
  const [open, setOpen] = useState(true)
  if (!open || !presets.length) return null
  return (
    <section aria-labelledby="try-h" className="mb-8">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 id="try-h" className="type-section">{presets.length} requests to try</h2>
        <Button variant="ghost" onClick={() => setOpen(false)}>Close</Button>
      </div>
      <LedgerList>
        {presets.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              className="motion-state -mx-3 grid min-h-[38px] w-[calc(100%+1.5rem)] gap-x-4 gap-y-0.5 px-3 py-2.5 text-left hover:bg-muted md:grid-cols-[var(--gutter)_minmax(0,1fr)_auto] md:items-baseline"
              onClick={() => {
                dispatch({ type: "view_as", person: p.draft.requester })
                dispatch({ type: "set_draft", draft: p.draft })
                router.push("/chat")
              }}
            >
              <span className="type-id text-muted-foreground">{p.id}</span>
              <span className="min-w-0">
                <span className="type-label block">{p.title}</span>
                <span className="block text-muted-foreground">{p.summary}</span>
              </span>
              <span className="type-meta text-muted-foreground">As <PersonName name={p.draft.requester} className="type-label text-foreground" /> <ArrowRight aria-hidden className="inline size-3.5" /></span>
            </button>
          </li>
        ))}
      </LedgerList>
    </section>
  )
}
