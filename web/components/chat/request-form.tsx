"use client"
import { useId, useState } from "react"

import { allowed } from "./rules"
import { RiskMark, TierBadge } from "@/components/domain/badges"
import { LedgerList, LedgerRow } from "@/components/domain/ledger"
import { KeyRef, PersonName } from "@/components/domain/people"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { useIsMobile } from "@/hooks/use-mobile"
import { ago, catalog, people, previewRequest, tools, useStore } from "@/lib/store"
import type { KeyRecord, RequestDraft } from "@/lib/types"

type Touched = Partial<Record<keyof RequestDraft, boolean>>

function Row({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="type-label">{label}</Label>
      {children}
      {hint && !error && <p className="type-meta text-muted-foreground">{hint}</p>}
      {error && <p id={`${id}-err`} role="alert" className="type-meta text-bad">{error}</p>}
    </div>
  )
}

function KeyRows({ keys, children }: { keys: KeyRecord[]; children: (k: KeyRecord) => React.ReactNode }) {
  return (
    <LedgerList>
      {keys.map((k) => (
        <LedgerRow key={k.id} gutter={<KeyRef id={k.id} />}>
          <span className="type-label">{k.name}</span>
          <span className="block text-muted-foreground">{children(k)}</span>
        </LedgerRow>
      ))}
    </LedgerList>
  )
}

function FormBody({ initial, onClose, onDone }: { initial: RequestDraft; onClose: () => void; onDone: () => void }) {
  const { state, dispatch } = useStore()
  const uid = useId()
  const [raw, setDraft] = useState(initial)
  const [touched, setTouched] = useState<Touched>({})
  const [submitted, setSubmitted] = useState(false)
  const [mode, setMode] = useState<"" | "new">("")
  const [formError, setFormError] = useState("")
  const set = (patch: Partial<RequestDraft>) => setDraft((d) => ({ ...d, ...patch }))
  const touch = (f: keyof RequestDraft) => () => setTouched((t) => ({ ...t, [f]: true }))
  const id = (f: string) => `${uid}-${f}`

  // The rules set how long a key may last. A choice that became too long falls back to the longest allowed.
  const limits = previewRequest(state, raw).durations.map((d) => d.label)
  const draft = !raw.productionDown && limits.length > 0 && !limits.includes(raw.duration) ? { ...raw, duration: limits[0] } : raw
  const p = previewRequest(state, draft)
  const pr = previewRequest(state, draft, true)
  const emergency = draft.productionDown
  const hasDups = p.duplicates.length > 0
  const needsChoice = hasDups && !emergency
  const err = (f: keyof RequestDraft) => ((submitted || touched[f]) && (f !== "newKeyReason" || mode === "new") ? p.errors[f] : undefined)
  const inv = (f: keyof RequestDraft) => ({ id: id(f), "aria-invalid": !!err(f), "aria-describedby": err(f) ? `${id(f)}-err` : undefined })
  const actions = catalog.filter((c) => c.tool === draft.tool)
  const durations = limits.length > 0 ? limits : [draft.duration].filter(Boolean)
  const fallbacks = people.filter((x) => x.status === "active" && x.name !== draft.requester)

  const focusFirstError = () => setTimeout(() => document.querySelector<HTMLElement>("[role=dialog] [aria-invalid=true]")?.focus(), 0)
  const finish = (action: Parameters<typeof dispatch>[0]) => {
    if (!allowed(state, action)) return setFormError("Keybot could not send this request. Check the fields and try again.")
    dispatch(action)
    dispatch({ type: "set_draft", draft: null })
    onDone()
  }
  const send = (e?: React.FormEvent) => {
    e?.preventDefault()
    setSubmitted(true)
    setFormError("")
    if (needsChoice && mode !== "new") return
    if (Object.keys(p.errors).length > 0) return focusFirstError()
    finish({ type: "submit", draft })
  }
  const ask = () => {
    setSubmitted(true)
    setFormError("")
    if (Object.keys(pr.errors).length > 0) return focusFirstError()
    finish({ type: "ask_owner_to_reuse", draft })
  }
  const canAsk = Object.keys(pr.errors).length > 0 || allowed(state, { type: "ask_owner_to_reuse", draft })

  return (
    <form noValidate onSubmit={send} className="flex min-h-0 flex-1 flex-col">
      <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 space-y-4 p-4">
          <Row id={id("tool")} label="Tool" error={err("tool")}>
            <Select value={draft.tool} onValueChange={(v) => { set({ tool: v, actionIds: [] }); touch("tool")() }}>
              <SelectTrigger {...inv("tool")} className="w-full" onBlur={touch("tool")}><SelectValue placeholder="Choose a tool" /></SelectTrigger>
              <SelectContent>{tools.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
            </Select>
          </Row>

          <fieldset className="space-y-1.5" aria-describedby={err("actionIds") ? id("actionIds-err") : undefined}>
            <legend className="type-label mb-1.5">What the key should do</legend>
            {!draft.tool && <p className="text-muted-foreground">Choose a tool first.</p>}
            <ul className="space-y-2">
              {actions.map((c) => (
                <li key={c.id} className="flex items-start gap-2">
                  <Checkbox
                    id={id(c.id)}
                    className="mt-0.5"
                    checked={draft.actionIds.includes(c.id)}
                    aria-invalid={!!err("actionIds")}
                    onCheckedChange={(on) => { set({ actionIds: on ? [...draft.actionIds, c.id] : draft.actionIds.filter((x) => x !== c.id) }); touch("actionIds")() }}
                  />
                  <Label htmlFor={id(c.id)} className="flex flex-wrap items-center gap-x-2 gap-y-1 font-normal">{c.label}{c.risk && <RiskMark risk={c.risk} />}</Label>
                </li>
              ))}
            </ul>
            {err("actionIds") && <p id={id("actionIds-err")} role="alert" className="type-meta text-bad">{err("actionIds")}</p>}
          </fieldset>

          <Row id={id("target")} label="Target" error={err("target")} hint="The channel, repo or object the key works on.">
            <Input {...inv("target")} value={draft.target} onChange={(e) => set({ target: e.target.value })} onBlur={touch("target")} />
          </Row>
          <Row id={id("purpose")} label="Purpose" error={err("purpose")} hint="One sentence.">
            <Textarea {...inv("purpose")} rows={2} value={draft.purpose} onChange={(e) => set({ purpose: e.target.value })} onBlur={touch("purpose")} />
          </Row>

          {emergency ? (
            <p><span className="type-label">Time</span> <span className="text-muted-foreground">4 hours, fixed for an emergency.</span></p>
          ) : (
            <Row id={id("duration")} label="How long" error={err("duration")} hint={p.tier ? `At most ${durations[0]} for this risk.` : undefined}>
              <Select value={draft.duration} onValueChange={(v) => { set({ duration: v }); touch("duration")() }}>
                <SelectTrigger {...inv("duration")} className="w-full" onBlur={touch("duration")}><SelectValue /></SelectTrigger>
                <SelectContent>{durations.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
              </Select>
            </Row>
          )}

          <p><span className="type-label">Owner</span> <PersonName name={draft.requester} /></p>
          <Row id={id("fallbackOwner")} label="Fallback owner" error={err("fallbackOwner")} hint="Acts when you are away. Your manager by default.">
            <Select value={draft.fallbackOwner} onValueChange={(v) => { set({ fallbackOwner: v }); touch("fallbackOwner")() }}>
              <SelectTrigger {...inv("fallbackOwner")} className="w-full" onBlur={touch("fallbackOwner")}><SelectValue placeholder="Choose a person" /></SelectTrigger>
              <SelectContent>{fallbacks.map((x) => <SelectItem key={x.name} value={x.name}>{x.name}</SelectItem>)}</SelectContent>
            </Select>
          </Row>

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Checkbox id={id("productionDown")} checked={draft.productionDown} onCheckedChange={(on) => set({ productionDown: on === true })} />
              <Label htmlFor={id("productionDown")} className="type-label">Production is down</Label>
            </div>
            {emergency && (
              <Row id={id("incidentLink")} label="Incident link" error={err("incidentLink")} hint="The key is granted at once. Security reviews it the next working day.">
                <Input {...inv("incidentLink")} value={draft.incidentLink} onChange={(e) => set({ incidentLink: e.target.value })} onBlur={touch("incidentLink")} />
              </Row>
            )}
          </div>

          {p.ownUnused.length > 0 && (
            <section aria-label="Your own unused key" className="space-y-1.5">
              <h3 className="type-label">You already own a key for this tool that nobody uses</h3>
              <KeyRows keys={p.ownUnused}>{(k) => <>Last used {ago(state, k.lastUsedAt)}. Check it before you ask for a new one.</>}</KeyRows>
            </section>
          )}

          {hasDups && (
            <section aria-label="A key already does this" className="space-y-2">
              <h3 className="type-label">{emergency ? "A key already does this. Your emergency request still goes ahead." : "A key already does this"}</h3>
              <KeyRows keys={p.duplicates}>{(k) => <>Owner <PersonName name={k.owner} empty="No owner" emptyAlert />, last used {ago(state, k.lastUsedAt)}</>}</KeyRows>
              {!emergency && (
                <>
                  <div className="flex flex-wrap gap-2">
                    {canAsk && <Button type="button" variant={mode === "new" ? "outline" : "default"} onClick={ask}>Ask the owner to add your service</Button>}
                    <Button type="button" variant="outline" aria-expanded={mode === "new"} onClick={() => setMode("new")}>I need a new key</Button>
                  </div>
                  {mode === "new" && (
                    <Row id={id("newKeyReason")} label="Why do you need a new key?" error={err("newKeyReason")}>
                      <Textarea {...inv("newKeyReason")} rows={2} value={draft.newKeyReason} onChange={(e) => set({ newKeyReason: e.target.value })} onBlur={touch("newKeyReason")} />
                    </Row>
                  )}
                </>
              )}
            </section>
          )}
        </div>

        <aside aria-label="What happens next" aria-live="polite" className="self-start border-t bg-sidebar p-4 md:sticky md:top-0 md:h-full md:self-stretch md:border-t-0 md:border-l">
          <h3 className="type-section mb-2">What happens next</h3>
          {p.tier ? (
            <LedgerList>
              <LedgerRow gutter="Tier"><TierBadge tier={p.tier} long /><p className="mt-1">{p.tierReason}</p></LedgerRow>
              <LedgerRow gutter="Decided by"><PersonName name={p.decider} /></LedgerRow>
              {p.backup && <LedgerRow gutter="Backup"><PersonName name={p.backup} /></LedgerRow>}
              {p.thenSecurity && <LedgerRow gutter={emergency ? "Review" : "Security"}><PersonName name={p.thenSecurity} /></LedgerRow>}
              <LedgerRow gutter="Target">{p.targetTime}</LedgerRow>
            </LedgerList>
          ) : (
            <p className="text-muted-foreground">Choose a tool and what the key should do. The tier, who decides and the target time show here.</p>
          )}
        </aside>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t p-4">
        {formError && <p role="alert" className="type-meta mr-auto text-bad">{formError}</p>}
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        {(!needsChoice || mode === "new") && <Button type="submit">{emergency ? "Get the emergency key" : "Send request"}</Button>}
      </div>
    </form>
  )
}

/** The request form: a dialog, and a full-height sheet on phones. Closing clears the draft. */
export function RequestForm({ initial, onClose, onDone }: { initial: RequestDraft; onClose: () => void; onDone: () => void }) {
  const mobile = useIsMobile()
  const title = "Request a key"
  const text = "Pick plain actions. Keybot works out the risk and who decides."
  const body = <FormBody initial={initial} onClose={onClose} onDone={onDone} />
  if (mobile)
    return (
      <Sheet open onOpenChange={(o) => !o && onClose()}>
        <SheetContent side="right" className="w-full gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-none">
          <SheetHeader className="border-b"><SheetTitle className="type-section">{title}</SheetTitle><SheetDescription>{text}</SheetDescription></SheetHeader>
          {body}
        </SheetContent>
      </Sheet>
    )
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex max-h-[90dvh] w-[calc(100vw-2rem)] flex-col gap-0 p-0 sm:max-w-4xl">
        <DialogHeader className="border-b p-4"><DialogTitle className="type-section">{title}</DialogTitle><DialogDescription>{text}</DialogDescription></DialogHeader>
        {body}
      </DialogContent>
    </Dialog>
  )
}
