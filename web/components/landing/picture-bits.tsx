"use client"

import { CountTabs } from "@/components/domain/page"
import { GrantCard } from "@/components/domain/grant-card"
import type { Grant } from "@/lib/types"

// Two real parts take a function prop (a choice handler). A server file cannot pass a function to a client part,
// so these two small wrappers pass an empty one. The picture is inert: nothing here can be clicked or focused.
const noop = () => {}

/** The real selectable grant card, as in the decision screen. */
export function RadioCard({ grant, label, selected, name }: { grant: Grant; label: string; selected: boolean; name: string }) {
  return <GrantCard grant={grant} label={label} selected={selected} onSelect={noop} name={name} />
}

/** The real tabs of the Approvals list. */
export function PictureTabs({ value, items }: { value: string; items: { value: string; label: string; count?: number }[] }) {
  return <CountTabs value={value} onChange={noop} items={items} />
}
