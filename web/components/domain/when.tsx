"use client"
import { ago, useStore } from "@/lib/store"

/** A date in words ("yesterday", "129 days ago"). The exact day is in the title. exact adds it as text, for records. */
export function When({ iso, exact }: { iso: string; exact?: boolean }) {
  const { state } = useStore()
  const day = iso.slice(0, 10)
  return (
    <span className="type-id" title={day}>
      {ago(state, iso)}
      {exact && <>, {day}</>}
    </span>
  )
}
