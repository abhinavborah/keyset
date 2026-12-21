"use client"
import Link from "next/link"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { useStore } from "@/lib/store"
import { cn } from "@/lib/utils"

export function initials(name: string) {
  return name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase()
}

/** A person. Shows "(you)" for the viewer and a muted fallback for an empty name. */
export function PersonName({ name, empty = "No one", avatar = false, className }: { name: string; empty?: string; avatar?: boolean; className?: string }) {
  const { state } = useStore()
  if (!name) return <span className={cn("text-muted-foreground", className)}>{empty}</span>
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1.5", className)}>
      {avatar && (
        <Avatar className="size-5">
          <AvatarFallback className="text-2xs">{initials(name)}</AvatarFallback>
        </Avatar>
      )}
      <span className="truncate">{name}</span>
      {name === state.viewer && <span className="font-normal text-muted-foreground">(you)</span>}
    </span>
  )
}

/** A key id that links to its record. Pass name to show it next to the id. */
export function KeyRef({ id, name, className }: { id: string; name?: string; className?: string }) {
  return (
    <Link href={`/keys/record?id=${encodeURIComponent(id)}`} className={cn("inline-flex items-baseline gap-1.5 rounded-sm text-primary underline-offset-2 hover:underline", className)}>
      <span className="font-mono text-[0.85em]">{id}</span>
      {name && <span className="text-foreground">{name}</span>}
    </Link>
  )
}
