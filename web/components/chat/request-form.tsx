"use client"
import { Check, TriangleAlert } from "lucide-react"
import { useId, useState } from "react"
import { toast } from "sonner"

import { allowed } from "./rules"
import { RiskMark, TierBadge } from "@/components/domain/badges"
import { KeyIdentity } from "@/components/domain/key-identity"
import { PersonName } from "@/components/domain/people"
import { Stepper } from "@/components/domain/stepper"
import { ToolLogo } from "@/components/domain/tool-logo"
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
import type { AccessRequest, CatalogAction, KeyRecord, RequestDraft } from "@/lib/types"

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

/** Keys that may already do the job. Each is one row with an identity and a fact line. */
function KeyRows({ keys, children }: { keys: KeyRecord[]; children: (k: KeyRecord) => React.ReactNode }) {
  return (
    <ul className="divide-y rounded-xl border bg-card shadow-card">
      {keys.map((k) => (
        <li key={k.id} className="space-y-1 p-3">
          <KeyIdentity keyRecord={k} />
          <p className="type-meta text-muted-foreground">{children(k)}</p>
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

  const focusFirstError = () => setTimeout(() => document.querySelector<HTMLElement>("[role=dialog] [aria-invalid=true], form [aria-invalid=true]")?.focus(), 0)
  const finish = (action: Parameters<typeof dispatch>[0]) => {
    if (!allowed(state, action)) return setFormError("Keybot could not send this request. Check the fields and try again.")
    dispatch(action)
    dispatch({ type: "set_draft", draft: null })
    toast.success(action.type === "submit" && emergency ? "Emergency key requested." : "Request sent. Follow it in this chat.")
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


  const groups = groupActions(actions)
  const decider = people.some((x) => x.name === p.decider) ? p.decider : ""
  const related = emergency ? state.keys.find((k) => k.id === p.relatedKey) : undefined
  // A stand-in request, so the Stepper shows the real path and people before anything is sent.
  const stub = {
    ...draft,
    id: "",
    tier: p.tier ?? "1",
    tierReason: p.tierReason,
    status: !p.tier ? "with_tool_admin" : emergency ? "with_oncall_admin" : p.tier === "1" ? "ready" : "with_tool_admin",
    waitingOn: "",
    toolAdmin: decider,
    backupToolAdmin: p.backup,
    security: p.thenSecurity,
    submittedAt: state.now,
    stageSince: "",
    targetTime: "",
  } as unknown as AccessRequest

  return (
    <form noValidate onSubmit={send} className="flex min-h-0 flex-1 flex-col">
      <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[minmax(0,1fr)_21rem] md:overflow-hidden">
        <div className="min-w-0 space-y-5 p-5 md:min-h-0 md:overflow-y-auto">
          <Row id={id("tool")} label="Tool" error={err("tool")}>
            <Select value={draft.tool} onValueChange={(v) => { set({ tool: v, actionIds: [] }); touch("tool")() }}>
              <SelectTrigger {...inv("tool")} className="w-full" onBlur={touch("tool")}><SelectValue placeholder="Choose a tool" /></SelectTrigger>
              <SelectContent>{tools.map((t) => <SelectItem key={t} value={t}><ToolLogo tool={t} size={18} />{t}</SelectItem>)}</SelectContent>
            </Select>
          </Row>

          <fieldset className="space-y-3" aria-describedby={err("actionIds") ? id("actionIds-err") : undefined}>
            <legend className="type-label mb-1.5">What the key should do</legend>
            {!draft.tool && <p className="text-muted-foreground">Choose a tool first.</p>}
            {groups.map((g) => (
              <div key={g.level} role="group" aria-label={g.title} className="space-y-1.5">
                <p className="type-meta text-muted-foreground">{g.title}</p>
                <ul className="divide-y rounded-xl border bg-card shadow-card">
                  {g.items.map((c) => (
                    <li key={c.id} className="flex items-center gap-2.5 px-3 py-2.5">
                      <Checkbox
                        id={id(c.id)}
                        checked={draft.actionIds.includes(c.id)}
                        aria-invalid={!!err("actionIds") || undefined}
                        onCheckedChange={(on) => { set({ actionIds: on ? [...draft.actionIds, c.id] : draft.actionIds.filter((x) => x !== c.id) }); touch("actionIds")() }}
                      />
                      <Label htmlFor={id(c.id)} className="flex flex-1 flex-wrap items-center gap-x-2 gap-y-1 font-normal">{c.label}{c.risk === "high risk" && <RiskMark risk={c.risk} />}</Label>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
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

          <p className="flex items-center gap-2"><span className="type-label">Owner</span> <PersonName name={draft.requester} avatar /></p>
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
            <section aria-label="Your own unused key" className="space-y-2">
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

        <aside aria-label="What happens next" aria-live="polite" className="space-y-4 border-t bg-muted/50 p-5 md:min-h-0 md:overflow-y-auto md:border-t-0 md:border-l">
          <h3 className="type-section">What happens next</h3>
          {p.tier ? (
            <>
              <div className="space-y-2"><TierBadge tier={p.tier} long /><p>{p.tierReason}</p></div>
              <Stepper request={stub} />
              <dl className="space-y-2 border-t pt-3">
                <div><dt className="type-meta text-muted-foreground">{emergency ? "Granted by" : "Decided by"}</dt><dd>{decider ? <PersonName name={decider} avatar /> : p.decider}</dd></div>
                {p.backup && <div><dt className="type-meta text-muted-foreground">Backup</dt><dd><PersonName name={p.backup} avatar /></dd></div>}
                {p.thenSecurity && <div><dt className="type-meta text-muted-foreground">{emergency ? "Review" : "Then security"}</dt><dd><PersonName name={p.thenSecurity} avatar /></dd></div>}
                <div><dt className="type-meta text-muted-foreground">Target</dt><dd>{p.targetTime}</dd></div>
              </dl>
              {related && (
                <div className="space-y-1.5 border-t pt-3">
                  <p className="type-meta flex items-center gap-1.5 text-muted-foreground"><TriangleAlert aria-hidden className="size-3.5" />Related key, check it in review</p>
                  <KeyIdentity keyRecord={related} />
                </div>
              )}
            </>
          ) : (
            <p className="text-muted-foreground">Choose a tool and what the key should do. The tier, who decides and the target time show here.</p>
          )}
        </aside>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t p-4">
        {formError && <p role="alert" className="type-meta mr-auto text-bad">{formError}</p>}
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        {(!needsChoice || mode === "new") && <Button type="submit"><Check aria-hidden />{emergency ? "Get the emergency key" : "Send request"}</Button>}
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
      <DialogContent className="flex max-h-[90dvh] w-[calc(100vw-2rem)] flex-col gap-0 p-0 sm:max-w-5xl">
        <DialogHeader className="border-b p-4"><DialogTitle className="type-section">{title}</DialogTitle><DialogDescription>{text}</DialogDescription></DialogHeader>
        {body}
      </DialogContent>
    </Dialog>
  )
}
