"use client"
import { useState } from "react"

import { hoursBetween } from "./helpers"
import { StatusBadge } from "@/components/domain/badges"
import { LedgerList, LedgerRow } from "@/components/domain/ledger"
import { KeyRef, PersonName } from "@/components/domain/people"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { isEmergency } from "@/lib/core/rules"
import { people, rolesOf, useStore } from "@/lib/store"
import type { AccessRequest } from "@/lib/types"

export const EMERGENCY_STATES = ["emergency_live", "emergency_ended", "reviewed"]

/** The viewer may manage keys of this tool: its admin or security. The core checks the same. */
export function useCanManage(tool: string) {
  const { state } = useStore()
  const roles = rolesOf(state.viewer)
  return roles.toolAdminOf.includes(tool) || roles.security
}

export function EmergencyFacts({ r }: { r: AccessRequest }) {
  const { state, dispatch } = useStore()
  const manage = useCanManage(r.tool)
  const [pick, setPick] = useState("")
  if (!isEmergency(r.tier) || !EMERGENCY_STATES.includes(r.status)) return null
  const key = state.keys.find((k) => k.id === r.issuedKeyId)
  const related = state.keys.find((k) => k.id === r.relatedKey)
  const live = r.status === "emergency_live"
  const left = hoursBetween(r.expiresAt, state.now)
  return (
    <section className="mt-8" aria-labelledby="em-h">
      <h3 id="em-h" className="type-section mb-2">Emergency key</h3>
      <LedgerList>
        <LedgerRow gutter="Key">
          <span className="flex flex-wrap items-baseline gap-x-3">
            {key ? <KeyRef id={key.id} name={key.name} /> : r.issuedKeyId}
            {live ? <span className="type-label text-wait" title={`Ends ${r.expiresAt.replace("T", " ")}`}>Live, ends in {left} h</span> : key && <StatusBadge status={key.status} />}
          </span>
        </LedgerRow>
        <LedgerRow gutter="Incident"><span className="type-id break-all">{r.incidentLink}</span></LedgerRow>
        <LedgerRow gutter="Ended">{live ? "Not yet" : "Yes, the key no longer works"}</LedgerRow>
        {related && (
          <LedgerRow gutter="Related key">
            <p className="flex flex-wrap items-baseline gap-x-3">
              <KeyRef id={related.id} name={related.name} />
              <PersonName name={related.owner} empty="No owner" emptyAlert />
            </p>
            {!related.owner && manage && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Select value={pick} onValueChange={setPick}>
                  <SelectTrigger aria-label={`Owner for ${related.id}`} className="w-56"><SelectValue placeholder="Choose an owner" /></SelectTrigger>
                  <SelectContent>
                    {people.filter((p) => p.status === "active").map((p) => <SelectItem key={p.name} value={p.name}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Button variant="outline" disabled={!pick} onClick={() => dispatch({ type: "set_owner", keyId: related.id, owner: pick })}>Assign owner</Button>
              </div>
            )}
          </LedgerRow>
        )}
      </LedgerList>
    </section>
  )
}
