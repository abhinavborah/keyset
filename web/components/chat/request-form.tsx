"use client"
import { Check, TriangleAlert } from "lucide-react"
import Link from "next/link"
import { useId, useState } from "react"

import { allowed, targetText } from "./rules"
import { TARGET_TIME } from "@/lib/core/rules.ts"
import { RiskMark, TierBadge } from "@/components/domain/badges"
import { KeyIdentity } from "@/components/domain/key-identity"
import { PersonName } from "@/components/domain/people"
import { Stepper } from "@/components/domain/stepper"
import { ToolLogo } from "@/components/domain/tool-logo"
import { Button } from "./touch"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Picker, personOptions } from "@/components/domain/picker"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { useIsMobile } from "@/hooks/use-mobile"
import { ago, catalog, people, previewRequest, tools, useStore } from "@/lib/store"
import type { AccessRequest, CatalogAction, KeyRecord, RequestDraft } from "@/lib/types"
import { cn } from "@/lib/utils"

type Touched = Partial<Record<keyof RequestDraft, boolean>>

function Row({ id, label, error, hint, required, children }: { id: string; label: string; error?: string; hint?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="type-label">{label}{required && <span className="type-meta ml-1.5 font-normal text-muted-foreground">(required)</span>}</Label>
      {children}
      {hint && !error && <p className="type-meta text-muted-foreground">{hint}</p>}
      {error && <p id={`${id}-err`} role="alert" className="type-meta text-bad">{error}</p>}
    </div>
  )
}

/** Keys that may already do the job. Each is one row with an identity and a fact line. */
function KeyRows({ keys, children }: { keys: KeyRecord[]; children: (k: KeyRecord) => React.ReactNode }) {
  return (
    <ul className="divide-y rounded-xl border bg-card shadow-card">
      {keys.map((k) => (
        <li key={k.id} className="space-y-1 p-3">
          <KeyIdentity keyRecord={k} />
          <p className="type-meta break-words text-muted-foreground [overflow-wrap:anywhere]">{children(k)}</p>
        </li>
      ))}
    </ul>
  )
}

const LEVELS = [
  { level: "read", title: "Look only" },
  { level: "write", title: "Make changes" },
  { level: "admin", title: "Full control" },
] as const

/** Actions of one tool, grouped and ordered from low to high risk. Only high risk carries a mark. */
function groupActions(actions: CatalogAction[]) {
  return LEVELS.map((l) => ({ ...l, items: actions.filter((c) => c.accessLevel === l.level).sort((a, b) => Number(a.risk === "high risk") - Number(b.risk === "high risk")) })).filter((g) => g.items.length > 0)
}

function FormBody({ raw, setDraft, onClose, onDone }: { raw: RequestDraft; setDraft: React.Dispatch<React.SetStateAction<RequestDraft>>; onClose: () => void; onDone: () => void }) {
  const { state, dispatch } = useStore()
  const uid = useId()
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
  const ownDup = p.duplicates.find((k) => k.owner === draft.requester)
  const needsChoice = hasDups && !emergency
  const choosing = needsChoice && mode !== "new"
  const err = (f: keyof RequestDraft) => ((submitted || touched[f]) && (f !== "newKeyReason" || mode === "new") ? p.errors[f] : undefined)
  const inv = (f: keyof RequestDraft) => ({ id: id(f), "aria-invalid": !!err(f), "aria-describedby": err(f) ? `${id(f)}-err` : undefined })
  const actions = catalog.filter((c) => c.tool === draft.tool)
  const durations = limits.length > 0 ? limits : [draft.duration].filter(Boolean)

  const focusFirstError = () => setTimeout(() => document.querySelector<HTMLElement>("[role=dialog] [aria-invalid=true], form [aria-invalid=true]")?.focus(), 0)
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
    if (choosing) return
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


  const groups = groupActions(actions)
  const decider = people.some((x) => x.name === p.decider) ? p.decider : ""
  const asker = canAsk && !ownDup ? (p.duplicates.find((k) => k.owner)?.owner ?? decider) : decider
  // A key owner answers first when the request asks to add a service: the owner has 4 hours, the Tier 2 time.
  const ownerFirst = canAsk && !ownDup && !emergency && p.duplicates.some((k) => k.owner)
  const related = emergency ? state.keys.find((k) => k.id === p.relatedKey) : undefined
  // A stand-in request, so the Stepper shows the real path and people before anything is sent.
  const stub = {
    ...draft,
    id: "",
    tier: p.tier ?? "1",
    tierReason: p.tierReason,
    status: !p.tier ? "with_tool_admin" : emergency ? "with_oncall_admin" : decider ? "with_tool_admin" : "ready",
    waitingOn: "",
    toolAdmin: decider,
    backupToolAdmin: p.backup,
    security: p.thenSecurity,
    submittedAt: state.now,
    stageSince: "",
    targetTime: ownerFirst ? TARGET_TIME["2"] : targetText(p.tier ?? "", p.targetTime),
  } as unknown as AccessRequest

  return (
    <form noValidate onSubmit={send} className="flex min-h-0 flex-1 flex-col">
      <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[minmax(0,1fr)_21rem] md:overflow-hidden">
        <div className="min-w-0 space-y-5 p-5 md:min-h-0 md:overflow-y-auto">
          <Row id={id("tool")} required label="Tool" error={err("tool")}>
            <Picker {...inv("tool")} value={draft.tool} onChange={(v) => set({ tool: v, actionIds: [] })} onClose={touch("tool")} options={toolOptions} placeholder="Choose a tool" search="Search, for example billing" />
          </Row>

          <fieldset className="space-y-3" aria-describedby={err("actionIds") ? id("actionIds-err") : undefined}>
            <legend className="type-label mb-1.5">What the key should do</legend>
            {!draft.tool && <p className="text-muted-foreground">Choose a tool first.</p>}
            {groups.map((g) => (
              <div key={g.level} role="group" aria-label={g.title} className="space-y-1.5">
                <p className="type-meta text-muted-foreground">{g.title}</p>
                <ul className="divide-y rounded-xl border bg-card shadow-card">
                  {g.items.map((c) => (
                    <li key={c.id} className="flex items-center gap-2.5 px-3 py-2.5 max-md:min-h-11">
                      <Checkbox
                        id={id(c.id)}
                        checked={draft.actionIds.includes(c.id)}
                        aria-invalid={!!err("actionIds") || undefined}
                        onCheckedChange={(on) => { set({ actionIds: on ? [...draft.actionIds, c.id] : draft.actionIds.filter((x) => x !== c.id) }); touch("actionIds")() }}
                      />
                      <Label htmlFor={id(c.id)} className="flex flex-1 flex-wrap items-center gap-x-2 gap-y-1 self-stretch font-normal">{c.label}{c.risk === "high risk" && <RiskMark risk={c.risk} />}</Label>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {err("actionIds") && <p id={id("actionIds-err")} role="alert" className="type-meta text-bad">{err("actionIds")}</p>}
          </fieldset>

          <Row id={id("target")} required label="Target" error={err("target")} hint="The channel, repo or object the key works on.">
            <Input {...inv("target")} className="max-md:min-h-11" value={draft.target} onChange={(e) => set({ target: e.target.value })} onBlur={touch("target")} />
          </Row>
          <Row id={id("purpose")} required label="Purpose" error={err("purpose")} hint="One sentence.">
            <Textarea {...inv("purpose")} rows={2} value={draft.purpose} onChange={(e) => set({ purpose: e.target.value })} onBlur={touch("purpose")} />
          </Row>

          {emergency ? (
            <p><span className="type-label">Time</span> <span className="text-muted-foreground">4 hours, fixed for an emergency.</span></p>
          ) : (
            <Row id={id("duration")} label="How long" error={err("duration")} hint={p.tier ? `At most ${durations[0]} for this risk.` : undefined}>
              <Select value={draft.duration} onValueChange={(v) => { set({ duration: v }); touch("duration")() }}>
                <SelectTrigger {...inv("duration")} className="w-full max-md:min-h-11" onBlur={touch("duration")}><SelectValue /></SelectTrigger>
                <SelectContent>{durations.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
              </Select>
            </Row>
          )}

          <p className="flex items-center gap-2"><span className="type-label">Owner</span> <PersonName name={draft.requester} avatar /></p>
          <Row id={id("fallbackOwner")} label="Fallback owner" error={err("fallbackOwner")} hint="Acts when you are away. Your manager by default.">
            <Picker {...inv("fallbackOwner")} value={draft.fallbackOwner} onChange={(v) => set({ fallbackOwner: v })} onClose={touch("fallbackOwner")} options={personOptions(draft.requester, state.left)} placeholder="Choose a person" search="Search by name, team, role or tool" />
          </Row>

          <div className="space-y-3">
            <div className="flex items-center gap-2 max-md:min-h-11">
              <Checkbox id={id("productionDown")} className="max-md:size-6" checked={draft.productionDown} onCheckedChange={(on) => set({ productionDown: on === true })} />
              <Label htmlFor={id("productionDown")} className="type-label self-stretch">Production is down</Label>
            </div>
            {emergency && (
              <Row id={id("incidentLink")} required label="Incident link" error={err("incidentLink")} hint="The key is granted at once. Security reviews it the next working day.">
                <Input {...inv("incidentLink")} className="max-md:min-h-11" value={draft.incidentLink} onChange={(e) => set({ incidentLink: e.target.value })} onBlur={touch("incidentLink")} />
              </Row>
            )}
          </div>
        </div>

        <aside aria-label="What happens next" aria-live="polite" className={cn("space-y-4 border-t bg-muted/50 p-5 md:min-h-0 md:overflow-y-auto md:border-t-0 md:border-l", choosing && "max-md:order-first max-md:border-t-0 max-md:border-b")}>
          {hasDups && (
            <section aria-label="A key already does this" className="space-y-3 border-b pb-5 last:border-b-0">
              <h3 className="type-section">A key already does this</h3>
              <p>{emergency ? "Your emergency request still goes ahead." : ownDup ? "You already own a key that does this." : canAsk ? "Ask its owner to add your service. You get no new key to look after." : "It has no owner to ask, so say why you need a new one."}</p>
              {!emergency && choosing && p.tier && (
                <p className="type-meta flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground">
                  <TierBadge tier={p.tier} />
                  {asker ? <><PersonName name={asker} /> answers in {targetText(p.tier, ownerFirst ? TARGET_TIME["2"] : p.targetTime)}.</> : "Nobody else needs to answer."}
                </p>
              )}
              {ownDup && !emergency && <Button asChild variant="outline"><Link href={`/keys/record?id=${encodeURIComponent(ownDup.id)}`}>Open your key {ownDup.id}</Link></Button>}
              <KeyRows keys={p.duplicates}>{(k) => <>{k.owner && "Owner "}<PersonName name={k.owner} empty="No owner" emptyAlert />, last used {ago(state, k.lastUsedAt)}</>}</KeyRows>
              {!emergency && mode === "new" && (
                <Row id={id("newKeyReason")} required label="Why do you need a new key?" error={err("newKeyReason")}>
                  <Textarea {...inv("newKeyReason")} autoFocus rows={2} value={draft.newKeyReason} onChange={(e) => set({ newKeyReason: e.target.value })} onBlur={touch("newKeyReason")} />
                </Row>
              )}
            </section>
          )}
          {p.ownUnused.length > 0 && (
            <section aria-label="Your own unused key" className="space-y-3 border-b pb-5">
              <h3 className="type-section">{p.ownUnused.every((k) => k.owner === draft.requester) ? "You own an unused key" : p.ownUnused.every((k) => !k.owner) ? "A key you made and do not use" : "Keys of yours that you do not use"}</h3>
              <KeyRows keys={p.ownUnused}>{(k) => <>Last used {ago(state, k.lastUsedAt)}. Check it before you ask for a new one.</>}</KeyRows>
            </section>
          )}
          {!choosing && <>
          <h3 className="type-section">What happens next</h3>
          {p.tier ? (
            <>
              <div className="space-y-2"><TierBadge tier={p.tier} long /><p>{p.tierReason}</p></div>
              <Stepper request={stub} draft />
              <dl className="space-y-2 border-t pt-3 empty:hidden">
                {emergency && <div><dt className="type-meta text-muted-foreground">Granted by</dt><dd>{decider ? <PersonName name={decider} avatar /> : p.decider}</dd></div>}
                {p.backup && <div><dt className="type-meta text-muted-foreground">Backup</dt><dd><PersonName name={p.backup} avatar /></dd></div>}
              </dl>
              {related && (
                <div className="space-y-1.5 border-t pt-3">
                  <p className="type-meta flex items-center gap-1.5 text-muted-foreground"><TriangleAlert aria-hidden className="size-3.5" />Related key, check it in review</p>
                  <KeyIdentity keyRecord={related} />
                </div>
              )}
            </>
          ) : (
            <p className="text-muted-foreground">Choose a tool and what the key should do. The tier, who decides and the time limit show here.</p>
          )}
          </>}
        </aside>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t p-4">
        {formError && <p role="alert" className="type-meta mr-auto text-bad">{formError}</p>}
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        {choosing && <Button type="button" variant={canAsk ? "outline" : "default"} onClick={() => setMode("new")}>I need a new key</Button>}
        {choosing && canAsk && <Button type="button" onClick={ask}>Ask the owner to add your service</Button>}
        {!choosing && <Button type="submit"><Check aria-hidden />{emergency ? "Get the emergency key" : "Send request"}</Button>}
      </div>
    </form>
  )
}

const toolOptions = tools.map((t) => ({ value: t, icon: <ToolLogo tool={t} size={20} /> }))

/** The request form: a dialog, and a full-height sheet on phones. Closing clears the draft. */
export function RequestForm({ initial, onClose, onDone, returnFocus }: { initial: RequestDraft; onClose: (edited?: RequestDraft) => void; onDone: () => void; returnFocus?: () => HTMLElement | null }) {
  const mobile = useIsMobile()
  const [raw, setDraft] = useState(initial)
  // A closed form with changed fields hands its draft back, so it can open with it next time.
  const close = () => onClose(JSON.stringify(raw) === JSON.stringify(initial) ? undefined : raw)
  const title = "Request a key"
  const text = "Pick plain actions. Keybot works out the risk and who decides."
  // The form has no trigger of its own, so hand focus back to the button that opened it.
  const back = (e: Event) => {
    const el = returnFocus?.()
    if (el) { e.preventDefault(); el.focus() }
  }
  const body = <FormBody raw={raw} setDraft={setDraft} onClose={close} onDone={onDone} />
  if (mobile)
    return (
      <Sheet open onOpenChange={(o) => !o && close()}>
        <SheetContent side="right" onCloseAutoFocus={back} className="w-full gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-none">
          <SheetHeader className="border-b"><SheetTitle className="type-section">{title}</SheetTitle><SheetDescription>{text}</SheetDescription></SheetHeader>
          {body}
        </SheetContent>
      </Sheet>
    )
  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent onCloseAutoFocus={back} className="flex max-h-[90dvh] w-[calc(100vw-2rem)] flex-col gap-0 p-0 sm:max-w-5xl">
        <DialogHeader className="border-b p-4"><DialogTitle className="type-section">{title}</DialogTitle><DialogDescription>{text}</DialogDescription></DialogHeader>
        {body}
      </DialogContent>
    </Dialog>
  )
}
