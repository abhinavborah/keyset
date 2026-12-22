"use client"
import Link from "next/link"

import { PersonAvatar } from "./person"
import { isHere, people, useStore } from "@/lib/store"
import { cn } from "@/lib/utils"

/**
 * A person. avatar adds the round initials. "(you)" shows for the viewer (set you={false} to hide it).
 * An empty name shows `empty`, in red when emptyAlert is set.
 */
export function PersonName({ name, empty = "No one", emptyAlert, avatar, size = 20, you = true, showLeft = true, className }: { name: string; empty?: string; emptyAlert?: boolean; avatar?: boolean; size?: number; you?: boolean; showLeft?: boolean; className?: string }) {
  const { state } = useStore()
  if (!name) return <span className={cn(emptyAlert ? "text-noowner" : "text-muted-foreground", className)}>{empty}</span>
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1.5", className)}>
      {avatar && <PersonAvatar name={name} size={size} />}
      <span className="truncate">{name}</span>
      {you && name === state.viewer && <span className="type-regular text-muted-foreground">(you)</span>}
      {showLeft && people.some((p) => p.name === name) && !isHere(state, name) && <span className="type-regular text-muted-foreground">(left)</span>}
    </span>
  )
}

/** A key id that links to its record. Pass name to show it next to the id. */
export function KeyRef({ id, name, className }: { id: string; name?: string; className?: string }) {
  return (
    <Link href={`/keys/record?id=${encodeURIComponent(id)}`} className={cn("motion-state inline-flex items-baseline gap-2 rounded-chip hover:text-primary max-md:-my-3 max-md:min-h-11 max-md:items-center", className)}>
      <span className="type-id">{id}</span>
      {name && <span className="type-label">{name}</span>}
    </Link>
  )
}
