"use client"
import { useMemo, useState } from "react"

import { PersonAvatar } from "@/components/domain/person"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { people, rolesOf, useStore, waitingOn } from "@/lib/store"

/** Every typed word must start a word in name, team or role. Scattered letters never match. */
const byWordStart = (value: string, search: string) => {
  const words = value.toLowerCase().split(/[^a-z0-9]+/)
  return search.toLowerCase().split(/\s+/).filter(Boolean).every((t) => words.some((w) => w.startsWith(t))) ? 1 : 0
}

/** The "Viewing as" switcher. children is the trigger button (it is passed with asChild). */
export function ViewerSwitcher({ children, side = "top", align = "start" }: { children: React.ReactNode; side?: "top" | "bottom"; align?: "start" | "end" }) {
  const { state, dispatch } = useStore()
  const [open, setOpen] = useState(false)
  const groups = useMemo(() => {
    const active = people.filter((p) => p.status === "active")
    const waits = (n: string) => { const w = waitingOn(state, n); return w.requests.length + w.reviews.length + w.claims.length }
    const g: Record<string, { p: (typeof people)[number]; n: number; tools: string[] }[]> = { "Security": [], "Tool admins": [], "Everyone else": [] }
    for (const p of active) {
      const r = rolesOf(p.name)
      g[r.security ? "Security" : r.toolAdminOf.length ? "Tool admins" : "Everyone else"].push({ p, n: waits(p.name), tools: r.toolAdminOf })
    }
    return Object.entries(g).filter(([, v]) => v.length)
  }, [state])
  const pick = (name: string) => { dispatch({ type: "view_as", person: name }); setOpen(false) }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent side={side} align={align} className="w-[min(21rem,calc(100vw-1.5rem))] p-0">
        <Command filter={byWordStart}>
          <CommandInput placeholder="Search by name, team, role or tool" />
          <CommandList className="max-h-[22rem]">
            <CommandEmpty>No active person matches.</CommandEmpty>
            {groups.map(([label, rows]) => (
              <CommandGroup key={label} heading={label}>
                {rows.map(({ p, n, tools }) => (
                  <CommandItem key={p.name} value={`${p.name} ${p.team} ${p.role} ${tools.join(" ")}`} onSelect={() => pick(p.name)} data-checked={p.name === state.viewer} className="gap-2.5 py-2">
                    <PersonAvatar name={p.name} size={28} />
                    <span className="min-w-0 flex-1">
                      <span className="type-label block truncate">{p.name}{p.name === state.viewer && " (viewing)"}</span>
                      <span className="type-meta block truncate text-muted-foreground">{p.role}, {p.team}</span>
                    </span>
                    {n > 0 && <span className="type-tag shrink-0 rounded-full bg-muted px-2 py-1 text-muted-foreground" aria-label={`${n} waiting on ${p.name}`}>{n} waiting</span>}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
