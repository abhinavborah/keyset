"use client"
import { ago, useStore } from "@/lib/store"

/** The one date for every screen. Today shows the clock time, other days show words. The exact date and time is in the title. */
export function When({ iso, exact }: { iso: string; exact?: boolean }) {
  const { state } = useStore()
  const day = iso.slice(0, 10)
  const time = iso.length > 10 ? iso.slice(11, 16) : ""
  const today = day === state.now.slice(0, 10)
  return (
    <span className="type-id" title={time ? `${day} ${time}` : day}>
      {today && time ? time : ago(state, iso)}
      {exact && <>, {day}</>}
    </span>
  )
}

/** Same as When, named for screens: the one date shown everywhere. */
export const DateText = When
