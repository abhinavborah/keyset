"use client"
import { Check, CircleAlert, Power, Siren } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { ActionBar, Body, DetailHeader, first, Heading, PurposeBox } from "./parts"
import { Context } from "./context"
import { minutesTo, spanMin } from "./helpers"
import { StatusBadge } from "@/components/domain/badges"
import { GrantCard } from "@/components/domain/grant-card"
import { KeyIdentity } from "@/components/domain/key-identity"
import { PersonName } from "@/components/domain/people"
import { When } from "@/components/domain/when"
import { Stepper } from "@/components/domain/stepper"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { canDo, people, rolesOf, useStore } from "@/lib/store"
import type { AccessRequest } from "@/lib/types"
import { cn } from "@/lib/utils"

export const EMERGENCY_STATES = ["emergency_live", "emergency_ended", "reviewed"]

/** The viewer may manage keys of this tool: its admin or security. The core checks the same. */
export function useCanManage(tool: string) {
  const { state } = useStore()
  const roles = rolesOf(state.viewer)
  return roles.toolAdminOf.includes(tool) || roles.security
}

function Check1({ ok, children, extra }: { ok: boolean; children: React.ReactNode; extra?: React.ReactNode }) {
  const Icon = ok ? Check : CircleAlert
  return (
    <li className="flex items-start gap-3 rounded-xl border bg-card px-4 py-3 shadow-card">
      <span aria-hidden className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full", ok ? "bg-ok-bg text-ok" : "bg-bad-bg text-bad")}><Icon size={13} strokeWidth={2} /></span>
      <div className="min-w-0 flex-1">
        <p><span className="sr-only">{ok ? "Done: " : "Not done: "}</span>{children}</p>
        {extra}
      </div>
    </li>
  )
}

/** Emergency live and emergency review: the countdown, what the key can do, Turn off now, and the checks before the review closes. */
export function EmergencyDetail({ r }: { r: AccessRequest }) {
  const { state, dispatch } = useStore()
  const manage = useCanManage(r.tool)
  const [pick, setPick] = useState("")
  const live = r.status === "emergency_live"
  const review = r.status === "emergency_ended"
  const key = state.keys.find((k) => k.id === r.issuedKeyId)
  const related = state.keys.find((k) => k.id === r.relatedKey)
  const left = minutesTo(state.now, r.expiresAt)
  const canClose = canDo(state, { type: "mark_reviewed", requestId: r.id })
  const reviewer = review && r.waitingOn === state.viewer && state.viewer !== r.requester
  const noOwner = !!related && !related.owner
  const ended = !!key && (key.status === "off" || key.status === "expired")

  return (
    <>
      <Body>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
          <DetailHeader r={r} />
          {live && (
            <div role="timer" aria-live="off" className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-wait-bg px-5 py-4">
              <Siren aria-hidden size={20} strokeWidth={1.75} className="text-wait" />
              <p className="type-title text-wait">{left > 0 ? `Ends in ${spanMin(left)}` : "Ending now"}</p>
              <p className="type-read text-muted-foreground">The key stops working at <When iso={r.expiresAt} exact />.</p>
            </div>
          )}
          {!live && <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><StatusBadge status={r.status} /><span className="type-read text-muted-foreground">{review ? "The key no longer works. Security reviews what happened." : "The review is closed."}</span></div>}
          <PurposeBox r={r} />
          <Stepper request={r} />
          {key && (
            <div className="flex items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 shadow-card">
              <KeyIdentity keyRecord={key} href={`/keys/record?id=${encodeURIComponent(key.id)}`} />
              <StatusBadge status={key.status} />
            </div>
          )}
          <div className="grid gap-3">
            <Heading>What the key can do</Heading>
            <GrantCard grant={r.granted ?? r.asked} label={live ? "Live now" : "Was live"} />
          </div>
          {(review || r.status === "reviewed") && (
            <div className="grid gap-3">
              <Heading>{review ? "Before the review closes" : "Checks"}</Heading>
              <ul className="grid gap-2.5">
                <Check1 ok={ended}>The emergency key no longer works.</Check1>
                <Check1 ok={!!r.incidentLink}>An incident is on record: <span className="type-id break-all">{r.incidentLink || "none"}</span></Check1>
                {related && (
                  <Check1
                    ok={!noOwner}
                    extra={
                      <div className="mt-1.5 grid gap-2">
                        <p className="type-meta text-muted-foreground">
                          <Link href={`/keys/record?id=${encodeURIComponent(related.id)}`} className="type-id text-primary hover:underline">{related.id}</Link> {related.name}, owner <PersonName name={related.owner} empty="no one" emptyAlert />
                        </p>
                        {noOwner && review && <p className="type-meta text-bad">{canClose.ok ? "Give it an owner." : canClose.reason}</p>}
                        {noOwner && manage && (
                          <div className="flex flex-wrap items-center gap-2">
                            <Select value={pick} onValueChange={setPick}>
                              <SelectTrigger aria-label={`Owner for ${related.id}`} className="w-56"><SelectValue placeholder="Choose an owner" /></SelectTrigger>
                              <SelectContent>
                                {people.filter((p) => p.status === "active").map((p) => <SelectItem key={p.name} value={p.name}>{p.name}</SelectItem>)}
                              </SelectContent>
                            </Select>
                            <Button variant="outline" disabled={!pick} onClick={() => dispatch({ type: "set_owner", keyId: related.id, owner: pick })}>Assign owner</Button>
                          </div>
                        )}
                      </div>
                    }
                  >
                    The related key has an owner.
                  </Check1>
                )}
              </ul>
            </div>
          )}
          <Context r={r} />
        </div>
      </Body>
      {live && (
        <ActionBar note={manage ? `${first(r.requester)} has this key until it ends. Turn it off if the incident is over.` : "Read only. A tool admin or security can turn this key off."}>
          {manage && <Button variant="destructive" onClick={() => dispatch({ type: "turn_off_key", keyId: r.issuedKeyId })}><Power aria-hidden />Turn off now</Button>}
        </ActionBar>
      )}
      {review && (
        <ActionBar note={reviewer ? (canClose.ok ? "All checks pass. Close the review." : canClose.reason) : <>Read only. The review waits on <PersonName name={r.waitingOn} className="type-label text-foreground" />.</>}>
          {reviewer && <Button disabled={!canClose.ok} onClick={() => dispatch({ type: "mark_reviewed", requestId: r.id })}><Check aria-hidden />Mark reviewed</Button>}
        </ActionBar>
      )}
      {r.status === "reviewed" && <ActionBar note="Reviewed. Nothing is left to do." />}
    </>
  )
}
