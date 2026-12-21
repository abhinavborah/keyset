"use client"
import Link from "next/link"

import { useStore } from "@/lib/store"
import { cn } from "@/lib/utils"

/** A person. Adds "(you)" for the viewer. An empty name shows `empty`, in red when emptyAlert is set. */
export function PersonName({ name, empty = "No one", emptyAlert, className }: { name: string; empty?: string; emptyAlert?: boolean; className?: string }) {
  const { state } = useStore()
  if (!name) return <span className={cn(emptyAlert ? "text-noowner" : "text-muted-foreground", className)}>{empty}</span>
  return (
    <span className={cn("inline-flex min-w-0 items-baseline gap-1.5", className)}>
      <span className="truncate">{name}</span>
      {name === state.viewer && <span className="type-regular text-muted-foreground">(you)</span>}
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
