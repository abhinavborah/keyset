"use client"
import { ChevronsUpDown } from "lucide-react"
import { useMemo, useState } from "react"

import { initials } from "@/components/domain/people"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { people, rolesOf, useStore, waitingOn } from "@/lib/store"

/** What this person can decide, in words. Empty when they only request keys. */
function decides(name: string) {
  const r = rolesOf(name)
  const out = r.toolAdminOf.length ? [`Tool admin: ${r.toolAdminOf.join(", ")}`] : []
  if (r.security) out.push("Security reviews")
  if (r.ownsKeys) out.push("Owns keys")
  return out.join(". ") || "Can request keys"
}

export function ViewerSwitcher() {
  const { state, dispatch } = useStore()
  const [open, setOpen] = useState(false)
  const { suggested, rest } = useMemo(() => {
    const active = people.filter((p) => p.status === "active")
    const busy = (n: string) => { const w = waitingOn(state, n); return w.requests.length + w.reviews.length + w.claims.length > 0 }
    const isSuggested = (n: string) => busy(n) || rolesOf(n).security || rolesOf(n).toolAdminOf.length > 0
    return { suggested: active.filter((p) => isSuggested(p.name)), rest: active.filter((p) => !isSuggested(p.name)) }
  }, [state])
  const pick = (name: string) => { dispatch({ type: "view_as", person: name }); setOpen(false) }
  const row = (p: (typeof people)[number]) => (
    <CommandItem key={p.name} value={`${p.name} ${p.team} ${p.role}`} onSelect={() => pick(p.name)} className="items-start gap-2 py-1.5" data-checked={p.name === state.viewer}>
      <Avatar className="mt-0.5 size-6"><AvatarFallback className="type-meta">{initials(p.name)}</AvatarFallback></Avatar>
      <span className="min-w-0">
        <span className="block truncate type-label">{p.name}{p.name === state.viewer && " (viewing)"}</span>
        <span className="block truncate type-meta text-muted-foreground">{p.role}, {p.team}</span>
        <span className="block type-meta text-muted-foreground">{decides(p.name)}</span>
      </span>
    </CommandItem>
  )
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="min-w-0 max-w-[11rem] justify-between sm:max-w-none" aria-label={`Viewing as ${state.viewer}. Change person`}>
          <span className="hidden text-muted-foreground sm:inline">Viewing as</span>
          <span className="truncate type-label">{state.viewer}</span>
          <ChevronsUpDown className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(22rem,calc(100vw-1.5rem))] p-0">
        <Command>
          <CommandInput placeholder="Search by name, team or role" />
          <CommandList className="max-h-80">
            <CommandEmpty>No active person matches.</CommandEmpty>
            {suggested.length > 0 && <CommandGroup heading="Suggested">{suggested.map(row)}</CommandGroup>}
            <CommandGroup heading="Everyone else">{rest.map(row)}</CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
