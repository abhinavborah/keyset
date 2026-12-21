"use client"
import { useState } from "react"
import { allowed } from "./model"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { people, useStore } from "@/lib/store"
import type { KeyRecord } from "@/lib/types"

/** Search active people and pick one. Only people the core accepts are listed. */
export function SetOwnerDialog({ keyRecord: k, open, onOpenChange }: { keyRecord: KeyRecord; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { state, dispatch } = useStore()
  const [q, setQ] = useState("")
  const list = people
    .filter((p) => p.status === "active" && allowed(state, { type: "set_owner", keyId: k.id, owner: p.name }))
    .filter((p) => `${p.name} ${p.team} ${p.role}`.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="type-section">Set an owner for {k.name}</DialogTitle>
          <DialogDescription>Search people who work at Kestrel now.</DialogDescription>
        </DialogHeader>
        <Input aria-label="Search people" placeholder="Name, team or role" value={q} onChange={(e) => setQ(e.target.value)} />
        <ul className="max-h-64 divide-y overflow-y-auto border-y" aria-label="People">
          {list.map((p) => (
            <li key={p.name}>
              <button
                type="button"
                className="motion-state flex min-h-[38px] w-full items-baseline justify-between gap-3 px-1 py-2 text-left hover:bg-muted"
                onClick={() => { dispatch({ type: "set_owner", keyId: k.id, owner: p.name }); setQ(""); onOpenChange(false) }}
              >
                <span className="type-label">{p.name}</span>
                <span className="type-meta text-muted-foreground">{p.team}, {p.role}</span>
              </button>
            </li>
          ))}
          {list.length === 0 && <li className="type-meta py-3 text-muted-foreground">No active person matches.</li>}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
