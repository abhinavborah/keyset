"use client"
import { useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Bot, ChevronLeft, Power, TriangleAlert, UserPlus } from "lucide-react"
import { allowed, tierWhy } from "./model"
import { SetOwnerDialog } from "./set-owner-dialog"
import { TurnOffDialog } from "./turn-off-dialog"
import { StatusBadge, TierBadge, RiskMark } from "@/components/domain/badges"
import { CheckList } from "@/components/domain/check-list"
import { KeyRef, PersonName } from "@/components/domain/people"
import { PersonAvatar } from "@/components/domain/person"
import { EmptyState, PageBody, SectionHeading } from "@/components/domain/page"
import { ToolLogo } from "@/components/domain/tool-logo"
import { When } from "@/components/domain/when"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { canDo, people, scopeText, useStore } from "@/lib/store"
import type { KeyRecord } from "@/lib/types"

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 border-b py-3">
      <dt className="type-meta text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 break-words">{children}</dd>
    </div>
  )
}

/** What is wrong with the key and what to do next. Each line says one thing. */
function warnings(k: KeyRecord, canOwn: boolean): { id: string; text: string }[] {
  const out: { id: string; text: string }[] = []
  if (!k.owner) out.push({ id: "owner", text: canOwn ? "Nobody owns this key, so nobody can renew or review it. Set an owner." : "Nobody owns this key, so nobody can renew or review it. Ask its tool admin or security to set an owner." })
  if (k.creatorStatus === "left") out.push({ id: "left", text: `${k.createdBy} made this key and has left Kestrel. Check that the owner still needs it.` })
  if (k.dependsOn) out.push({ id: "depends", text: `${k.dependsOn} depends on it. Tell its owner before you turn it off.` })
  if (k.status === "paused") out.push({ id: "paused", text: "It is paused and is turned off 14 days after the pause, unless someone turns it back on." })
  return out
}

export function RecordView() {
  const { state, dispatch } = useStore()
  const id = useSearchParams().get("id") ?? ""
  const k = state.keys.find((x) => x.id === id)
  const [confirm, setConfirm] = useState(false)
  const [ownerOpen, setOwnerOpen] = useState(false)

  if (!k) {
    return (
      <PageBody>
        <EmptyState
          art="key"
          title={id ? `No key with the id ${id}` : "No key id given"}
          description="The id may be mistyped, or the key is not in this list."
          action={<Button asChild variant="outline"><Link href="/keys">Back to all keys</Link></Button>}
        />
      </PageBody>
    )
  }

  const off = canDo(state, { type: "turn_off_key", keyId: k.id })
  const on = canDo(state, { type: "turn_on_key", keyId: k.id })
  const canOwn = people.some((p) => allowed(state, { type: "set_owner", keyId: k.id, owner: p.name }))
  const ownRefusal = canDo(state, { type: "set_owner", keyId: k.id, owner: people.find((p) => p.status === "active")?.name ?? "" })
  const ended = k.status === "off" || k.status === "expired"
  const dups = [...state.keys.filter((o) => o.id === k.duplicateOf), ...state.keys.filter((o) => o.duplicateOf === k.id)]
  const warn = ended ? [] : warnings(k, canOwn)
  const unowned = !k.owner && k.status === "active"
  const refusals = [
    !canOwn && !ownRefusal.ok && !ended ? ownRefusal.reason : "",
    !off.ok && !ended && k.status !== "off" ? off.reason : "",
  ].filter(Boolean).filter((r, i, a) => a.indexOf(r) === i)
  const can = scopeText(k.scopes).map((s) => (s.risk && !(k.sensitivity === "public" && s.risk === "sensitive data") ? <span key={s.text}>{s.text} <RiskMark risk={s.risk} /></span> : s.text))

  return (
    <PageBody>
      <Link href="/keys" className="motion-state type-meta -ml-2 mb-2 inline-flex min-h-11 items-center gap-0.5 rounded-control px-2 text-muted-foreground hover:text-primary md:min-h-8">
        <ChevronLeft aria-hidden size={15} strokeWidth={1.75} />All keys
      </Link>
      <header className="mb-6 flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="flex min-w-0 items-center gap-4">
          <ToolLogo tool={k.tool} size={48} />
          <div className="min-w-0">
            <h1 className="type-title break-words">{k.name}</h1>
            <p className="type-meta mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-muted-foreground">
              <span>{k.tool}, {k.id}</span>
              <StatusBadge status={k.status} />
              <TierBadge tier={k.tier} />
            </p>
          </div>
        </div>
        {!ended && (
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Actions">
            {canOwn && <Button variant={k.owner ? "outline" : "default"} onClick={() => setOwnerOpen(true)}><UserPlus aria-hidden />{k.owner ? "Change owner" : "Set owner"}</Button>}
            {on.ok && <Button variant="outline" onClick={() => dispatch({ type: "turn_on_key", keyId: k.id })}>Turn key back on</Button>}
            <Button variant="destructive" disabled={!off.ok} onClick={() => setConfirm(true)}><Power aria-hidden />{unowned ? "Pause key for 14 days" : "Turn off key"}</Button>
          </div>
        )}
      </header>

      {refusals.length > 0 && (
        <ul className="type-meta mb-4 space-y-1 text-muted-foreground" role="status">
          {refusals.map((r) => <li key={r}>{r}</li>)}
        </ul>
      )}

      {warn.length > 0 && (
        <Alert variant="destructive" className="mb-6 border-bad-bg bg-bad-bg">
          <TriangleAlert aria-hidden />
          <AlertTitle className="type-label">{warn.length === 1 ? "This key needs attention" : "This key needs attention in " + warn.length + " ways"}</AlertTitle>
          <AlertDescription>
            <ul className="space-y-1">{warn.map((w) => <li key={w.id}>{w.text}</li>)}</ul>
          </AlertDescription>
        </Alert>
      )}

      <dl className="grid gap-x-10 border-t md:grid-cols-2">
        <Fact label="Purpose">{k.purpose || <span className="text-noowner">No purpose on record</span>}</Fact>
        <Fact label="Owner"><PersonName name={k.owner} avatar size={22} empty="No owner" emptyAlert /></Fact>
        <Fact label="Fallback owner"><PersonName name={k.fallbackOwner} avatar size={22} empty="None on record" /></Fact>
        <Fact label="Made by"><span className="flex flex-wrap items-center gap-x-2"><PersonName name={k.createdBy} avatar size={22} /><span className="text-muted-foreground"><When iso={k.createdAt} /></span></span></Fact>
        <Fact label="Last used">{k.lastUsedAt ? <When iso={k.lastUsedAt} exact /> : "Never"}</Fact>
        <Fact label="Expires">{k.expiresAt ? <When iso={k.expiresAt} exact /> : "No end date"}</Fact>
        <Fact label="Environment">{k.environment}</Fact>
        <Fact label="Target">{k.target}</Fact>
        <Fact label="Why this risk level">{tierWhy(k)}</Fact>
        {dups.length > 0 && <Fact label="Duplicates">{dups.map((d) => <p key={d.id}><KeyRef id={d.id} name={d.name} /></p>)}</Fact>}
      </dl>

      <SectionHeading>What this key can do</SectionHeading>
      <CheckList can={can} />
      <p className="type-code mt-3 break-words text-muted-foreground">{k.scopes}</p>

      <SectionHeading>History</SectionHeading>
      {k.history.length === 0 ? (
        <p className="text-muted-foreground">No history yet.</p>
      ) : (
        <ol className="relative">
          {[...k.history].reverse().map((e, i, all) => (
            <li key={i} className="relative flex gap-3 pb-5 last:pb-0">
              {i < all.length - 1 && <span aria-hidden className="absolute top-8 bottom-0 left-[13px] w-px bg-border" />}
              {e.actor === "Keybot"
                ? <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground"><Bot size={15} strokeWidth={1.75} /></span>
                : <PersonAvatar name={e.actor} size={28} />}
              <div className="min-w-0 pt-0.5">
                <p>{e.text}</p>
                <p className="type-meta text-muted-foreground">{e.actor}, <When iso={e.at} /></p>
              </div>
            </li>
          ))}
        </ol>
      )}

      <TurnOffDialog keyRecord={k} open={confirm} onOpenChange={setConfirm} />
      <SetOwnerDialog keyRecord={k} open={ownerOpen} onOpenChange={setOwnerOpen} />
    </PageBody>
  )
}
