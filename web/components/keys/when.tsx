"use client"
import { when } from "./model"
import { useStore } from "@/lib/store"

/** A date in words, with the exact day in the title attribute. */
export function When({ iso, empty = "Never" }: { iso: string; empty?: string }) {
  const { state } = useStore()
  if (!iso) return <>{empty}</>
  return <span className="type-id" title={iso.slice(0, 10)}>{when(state, iso)}</span>
}
