"use client"
import { X } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { PersonName } from "@/components/domain/people"
import { Button } from "@/components/ui/button"
import { presets, useStore } from "@/lib/store"

/** The 4 hard cases. Each one sets the draft, switches the viewer and opens chat. */
export function TryPanel() {
  const { dispatch } = useStore()
  const router = useRouter()
  const [open, setOpen] = useState(true)
  if (!open || !presets.length) return null
  return (
    <section aria-labelledby="try-h" className="mb-6 rounded-panel border bg-muted/40 p-4">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 id="try-h" className="type-strong">{presets.length} requests to try</h2>
          <p className="text-muted-foreground">Each one opens the request form as the person who would send it.</p>
        </div>
        <Button size="icon-sm" variant="ghost" aria-label="Close this panel" onClick={() => setOpen(false)}><X /></Button>
      </div>
      <ul className="grid gap-2 md:grid-cols-2">
        {presets.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              className="flex h-full w-full flex-col gap-0.5 rounded-control border bg-background p-3 text-left transition-colors hover:border-foreground/30"
              onClick={() => {
                dispatch({ type: "view_as", person: p.draft.requester })
                dispatch({ type: "set_draft", draft: p.draft })
                router.push("/chat")
              }}
            >
              <span className="flex items-center gap-2">
                <span className="type-id type-meta text-muted-foreground">{p.id}</span>
                <span className="type-label">{p.title}</span>
              </span>
              <span className="text-muted-foreground">{p.summary}</span>
              <span className="mt-1 type-meta text-muted-foreground">As <PersonName name={p.draft.requester} className="text-foreground" /></span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
