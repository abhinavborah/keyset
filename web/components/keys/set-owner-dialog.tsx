"use client"
import { useState } from "react"
import { allowed } from "./model"
import { PersonAvatar } from "@/components/domain/person"
import { SearchInput } from "@/components/domain/page"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { score } from "@/lib/search"
import { people, rolesOf, useStore } from "@/lib/store"
import type { KeyRecord } from "@/lib/types"

/** Search active people and pick one. Only people the core accepts are listed. */
export function SetOwnerDialog({ keyRecord: k, open, onOpenChange }: { keyRecord: KeyRecord; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { state, dispatch } = useStore()
  const [q, setQ] = useState("")
  const list = people
    .filter((p) => p.status === "active" && allowed(state, { type: "set_owner", keyId: k.id, owner: p.name }))
    .filter((p) => score(`${p.name} ${p.team} ${p.role} ${rolesOf(p.name).toolAdminOf.join(" ")}`, q) > 0)
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) setQ(""); onOpenChange(o) }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="type-section">{k.owner ? "Change" : "Set"} the owner of {k.name}</DialogTitle>
          <DialogDescription>Pick someone who works at Kestrel now. They become the person to ask about this key.</DialogDescription>
        </DialogHeader>
        <SearchInput value={q} onChange={setQ} placeholder="Search by name, team, role or tool" />
        <ul className="-mx-1 max-h-72 overflow-y-auto" aria-label="People">
          {list.map((p) => (
            <li key={p.name}>
              <button
                type="button"
                className="motion-state flex min-h-11 w-full items-center gap-3 rounded-control px-2 py-1.5 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                onClick={() => { dispatch({ type: "set_owner", keyId: k.id, owner: p.name }); setQ(""); onOpenChange(false) }}
              >
                <PersonAvatar name={p.name} size={30} />
                <span className="min-w-0">
                  <span className="type-label block truncate">{p.name}{p.name === state.viewer && <span className="type-regular text-muted-foreground"> (you)</span>}</span>
                  <span className="type-meta block truncate text-muted-foreground">{p.role}, {p.team}</span>
                </span>
              </button>
            </li>
          ))}
          {list.length === 0 && <li className="type-meta px-2 py-3 text-muted-foreground">No active person matches.</li>}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
