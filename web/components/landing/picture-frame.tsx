import { Check, ChevronLeft, ChevronRight, ChevronDown, ChevronsUpDown, Clock, Home, Inbox, KeyRound, Menu, MessageSquare, RotateCcw, Route, Undo2, UserCheck, X } from "lucide-react"

import { atText, DONE, dueAt, hoursBetween, leftLabel, span } from "@/components/approvals/helpers"
import { ActionBar, Body, Heading, PurposeBox } from "@/components/approvals/parts"
import { requestTitle, rowTitle, shownGrant } from "@/components/approvals/title"
import { BrandMark } from "@/components/brand-mark"
import { StatusBadge, TierBadge } from "@/components/domain/badges"
import { GrantCard } from "@/components/domain/grant-card"
import { PersonAvatar } from "@/components/domain/person"
import { StepperView } from "@/components/domain/stepper"
import { ToolLogo } from "@/components/domain/tool-logo"
import { Button } from "@/components/ui/button"
import { BRAND } from "@/lib/brand"
import { narrowerReason } from "@/lib/core/rules"
import { people, waitingOn } from "@/lib/core/state.ts"
import type { AccessRequest, AppState } from "@/lib/types"
import { cn } from "@/lib/utils"

import { PictureTabs, RadioCard } from "./picture-bits"

/*
 * One frame of the product picture: the Approvals screen as the app draws it, for one state of the core.
 * The real parts are used where they take plain props: BrandMark, PurposeBox, ActionBar, Body, Heading,
 * StepperView, GrantCard, TierBadge, StatusBadge, ToolLogo, PersonAvatar, Button and the list tabs.
 * Only the frames of parts that need the store or the router are copied, with the same classes:
 * the sidebar and its account card, the phone top bar, the list row, the request header (it reads the clock), the decide note, the result banner and the Context row.
 * In the app these read the store, so they cannot run here. Keep each copy in step with its source when the source changes.
 * Nothing here is interactive. The caller sets `inert` on the whole picture.
 */

type Props = { state: AppState; compact?: boolean }

const stamp = (iso: string) => {
  const d = new Date(iso)
  return `${d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}, ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`
}

const nav = [
  { label: "Home", Icon: Home },
  { label: "Chat", Icon: MessageSquare, count: "chat" },
  { label: "Approvals", Icon: Inbox, count: "approvals" },
  { group: "Inventory" },
  { label: "Keys", Icon: KeyRound },
  { label: "Claims", Icon: UserCheck, count: "claims" },
] as const

/** Copy of AppSidebar (shell/app-sidebar.tsx), static. */
function Sidebar({ state }: { state: AppState }) {
  const w = waitingOn(state, state.viewer)
  const approvals = w.requests.length + w.reviews.length
  const n: Record<string, number> = { approvals, claims: w.claims.length, chat: (approvals ? 1 : 0) + (w.claims.length ? 1 : 0) }
  const me = people.find((p) => p.name === state.viewer)
  const row = "type-meta flex h-8 w-full items-center gap-2 rounded-control px-1.5 text-left text-muted-foreground"
  return (
    <div className="flex h-full w-[236px] flex-none flex-col p-2">
      <div className="flex h-full min-h-0 flex-col px-1.5 pt-2 pb-1">
        <div className="px-2.5 pt-1.5 pb-4">
          <span className="type-wordmark -mx-1.5 flex items-center gap-[9px] px-1.5 py-1"><BrandMark className="size-6" />{BRAND}</span>
        </div>
        <nav className="flex-1 px-1">
          {nav.map((it) =>
            "group" in it ? (
              <p key={it.group} className="type-meta px-2.5 pt-3.5 pb-1.5 text-muted-foreground/90">{it.group}</p>
            ) : (
              <span
                key={it.label}
                className={cn("mb-0.5 flex h-[34px] items-center gap-2.5 rounded-control px-2.5 text-muted-foreground", it.label === "Approvals" && "bg-card font-medium text-foreground shadow-[0_0_0_1px_var(--border),0_1px_2px_#1c1b180d] [&_svg]:text-primary")}
              >
                <it.Icon aria-hidden size={17} strokeWidth={1.75} />
                {it.label}
                {"count" in it && !!n[it.count] && (
                  <span className={cn("type-id ml-auto grid h-5 min-w-5 place-items-center rounded-full px-1.5 font-medium", it.count === "approvals" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{n[it.count]}</span>
                )}
              </span>
            ),
          )}
        </nav>
        <div className="px-1 pb-1">
          <div className="mb-2.5 rounded-[10px] border border-dashed border-foreground/20 p-1.5">
            <span className={cn(row, "justify-between")}>
              <span className="flex items-center gap-2"><Clock aria-hidden size={14} strokeWidth={1.75} />{stamp(state.now)}</span>
              <ChevronDown aria-hidden size={14} strokeWidth={1.75} />
            </span>
            <span className={row}><Route aria-hidden size={14} strokeWidth={1.75} />Show the tour</span>
            <span className={row}><RotateCcw aria-hidden size={14} strokeWidth={1.75} />Reset the demo</span>
          </div>
          <span className="flex w-full items-center gap-2.5 rounded-[10px] border bg-card p-2.5 text-left shadow-card">
            <PersonAvatar name={state.viewer} size={32} />
            <span className="min-w-0 flex-1">
              <span className="type-label block truncate">{state.viewer}</span>
              <span className="type-meta block truncate text-muted-foreground">{me?.role}</span>
            </span>
            <ChevronsUpDown aria-hidden size={15} strokeWidth={1.75} className="shrink-0 text-muted-foreground" />
          </span>
        </div>
      </div>
    </div>
  )
}

/** Which tab of the list the request sits in, as ApprovalsView decides it. */
function tabOf(state: AppState, r: AccessRequest) {
  const w = waitingOn(state, state.viewer)
  const mine = new Set([...w.requests, ...w.reviews].map((x) => x.id))
  const counts = { mine: 0, waiting: 0 }
  for (const x of state.requests) {
    if (mine.has(x.id)) counts.mine++
    else if (!DONE.includes(x.status)) counts.waiting++
  }
  const tab = mine.has(r.id) ? "mine" : DONE.includes(r.status) ? "decided" : "waiting"
  return { tab, counts }
}

/** Copy of Row (approvals/approvals-view.tsx), selected. */
function Row({ state, r, waiting }: { state: AppState; r: AccessRequest; waiting: boolean }) {
  return (
    <span className="flex min-h-11 min-w-0 items-start gap-3 rounded-xl bg-selected p-3">
      <ToolLogo tool={r.tool} size={36} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="type-label min-w-0 flex-1 truncate">{rowTitle(r)}</span>
          <TierBadge tier={r.tier} />
        </span>
        <span className="type-meta mt-1.5 flex items-center justify-between gap-2 text-muted-foreground">
          <span className="flex min-w-0 items-center gap-1.5">
            <PersonAvatar name={r.requester} size={18} />
            <span className="truncate">{r.requester}</span>
          </span>
          {waiting ? (
            <span className="inline-flex shrink-0 items-center gap-1"><Clock aria-hidden size={13} strokeWidth={1.75} />{leftLabel(state.now, r)}</span>
          ) : (
            <StatusBadge status={r.status} />
          )}
        </span>
      </span>
    </span>
  )
}

/** The list pane of ApprovalsView, with the one request open. */
function ListPane({ state, r }: { state: AppState; r: AccessRequest }) {
  const { tab, counts } = tabOf(state, r)
  return (
    <div className="flex min-h-0 min-w-0 flex-col border-r">
      <div className="px-5 pt-[26px]">
        <h1 className="type-title mb-4">Approvals</h1>
        <PictureTabs value={tab} items={[{ value: "mine", label: "For you", count: counts.mine }, { value: "waiting", label: "Waiting", count: counts.waiting }, { value: "decided", label: "Decided" }]} />
      </div>
      <div className="mt-3 min-h-0 flex-1 px-3 pb-3">
        <Row state={state} r={r} waiting={tab !== "decided"} />
      </div>
      <p className="type-meta flex items-start gap-2.5 border-t px-5 py-4 pb-4 text-muted-foreground">
        <Undo2 aria-hidden size={15} strokeWidth={1.75} className="mt-0.5 shrink-0" />
        <span>If nobody answers by the time limit, the request moves to the backup.</span>
      </p>
    </div>
  )
}

/** A person with a small avatar. The store version also adds "(you)"; the viewer is never named here. */
function Who({ name, size = 20 }: { name: string; size?: number }) {
  return <span className="inline-flex min-w-0 items-center gap-1.5 type-label align-middle"><PersonAvatar name={name} size={size} /><span className="truncate">{name}</span></span>
}

/** Copy of DetailHeader (approvals/parts.tsx). Its date part reads the store, so the time is written here: today shows the clock time. */
function Header({ state, r }: { state: AppState; r: AccessRequest }) {
  const day = r.submittedAt.slice(0, 10)
  return (
    <header className="flex items-start gap-x-4">
      <ToolLogo tool={r.tool} size={52} className="shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1">
        <h2 className="type-section max-w-none leading-[1.05]">{requestTitle(r)}</h2>
        <p className="type-read mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><PersonAvatar name={r.requester} size={20} />{r.requester}, {r.team}<span aria-hidden className="ml-2">·</span></span>
          <span className="inline-flex items-center gap-x-2">
            <span className="type-id">{r.id}</span>
            <span aria-hidden>·</span>
            <span>asked <span className="type-id">{day === state.now.slice(0, 10) ? r.submittedAt.slice(11, 16) : day}</span></span>
          </span>
        </p>
      </div>
      <span className="shrink-0"><TierBadge tier={r.tier} /></span>
    </header>
  )
}

/** Copy of DecideNote and Result (approvals/decision-detail.tsx). */
function Banner({ state, r, decide }: { state: AppState; r: AccessRequest; decide: boolean }) {
  if (decide) {
    const backup = r.status === "with_tool_admin" && r.backupToolAdmin && r.backupToolAdmin !== state.viewer ? ` No answer by then moves it to your backup, ${r.backupToolAdmin}.` : ""
    return <p className="type-read rounded-xl wash bg-wait-bg px-5 py-3"><span className="type-label">You decide.</span> Answer by {atText(state.now, dueAt(r))}.{backup}</p>
  }
  const done = r.status === "ready" || r.status === "reused"
  return (
    <div className={cn("flex flex-wrap items-start gap-x-3.5 gap-y-2 rounded-xl px-5 py-4", done ? "wash bg-ok-bg" : "wash bg-wait-bg")}>
      <StatusBadge status={r.status} />
      <div className="type-read min-w-0 flex-1 basis-60">
        {done ? (
          <p>
            {r.granted ? <>Granted: {r.granted.sentence.replace(/\.$/, "")}. </> : null}
            {r.issuedKeyId && <span className="type-label inline-flex min-h-8 items-center gap-1 text-primary"><KeyRound aria-hidden size={14} strokeWidth={1.75} />{r.issuedKeyId}</span>}
          </p>
        ) : (
          <p>{r.waitingOn ? <>Read only. This waits on <Who name={r.waitingOn} />, due {atText(state.now, dueAt(r))}.</> : "Read only. Nothing is left to decide."}</p>
        )}
      </div>
    </div>
  )
}

/** Copy of the closed Context row (approvals/context.tsx). The keys and history counts use the same rules. */
function ContextRow({ state, r }: { state: AppState; r: AccessRequest }) {
  const theirs = state.keys.filter((k) => k.tool === r.tool && k.id !== r.issuedKeyId && (k.owner === r.requester || (!k.owner && k.createdBy === r.requester)))
  const bits = [`${theirs.length} ${theirs.length === 1 ? "key" : "keys"} on ${r.tool}`, `${r.history.length} in history`]
  return (
    <div className="rounded-xl border bg-card shadow-card">
      <div className="flex min-h-11 items-center gap-2.5 rounded-xl px-4 py-3">
        <ChevronRight aria-hidden size={16} strokeWidth={1.75} className="text-muted-foreground" />
        <span className="type-label">Context for this decision</span>
        <span className="type-meta text-muted-foreground">{bits.join(", ")}</span>
      </div>
    </div>
  )
}

/** The detail pane: DecisionDetail from approvals/decision-detail.tsx, for a request that is shown and not changed. */
function Detail({ state, r, compact }: Props & { r: AccessRequest }) {
  const decide = r.waitingOn === state.viewer && state.viewer !== r.requester
  const cardsClass = cn("grid gap-4", compact ? "grid-cols-1" : "grid-cols-2")
  let cards: React.ReactNode
  if (!decide && r.granted) {
    cards = <GrantCard grant={shownGrant(r.granted)} label="Granted" />
  } else if (!decide) {
    cards = (
      <div className={cardsClass}>
        {r.narrower && <GrantCard grant={shownGrant(r.narrower)} label="Suggested" />}
        <GrantCard grant={shownGrant(r.asked)} label="As asked" />
      </div>
    )
  } else {
    cards = (
      <div className={cardsClass}>
        <div data-pic="card" className="grid"><RadioCard grant={shownGrant(r.narrower!)} label="Suggested" selected name="pic-grant" /></div>
        <RadioCard grant={shownGrant(r.asked)} label="As asked" selected={false} name="pic-grant" />
      </div>
    )
  }
  const note = decide
    ? [r.tier === "3" && r.status === "with_tool_admin" ? "Security decides after you." : "", `${r.requester.split(" ")[0]} sees your choice at once.`].filter(Boolean).join(" ")
    : r.waitingOn
      ? `Waiting on ${r.waitingOn}${r.stageSince ? `, ${span(hoursBetween(state.now, r.stageSince))} so far` : ""}.`
      : "Nothing is left to decide."
  return (
    <>
      <Body>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
          <Header state={state} r={r} />
          <Banner state={state} r={r} decide={decide} />
          <PurposeBox r={r} />
          <StepperView request={r} viewer={state.viewer} now={state.now} />
          {r.toolAdminApproved && r.status === "with_security" && (
            <p className="type-read flex flex-wrap items-center gap-2"><PersonAvatar name={r.toolAdmin} size={20} />{r.toolAdmin} approved {r.toolAdminApproved === "narrower" ? "the narrower grant" : "as asked"}.{r.toolAdminApproved === "narrower" && <span className="text-muted-foreground">{narrowerReason(r.target)}</span>}</p>
          )}
          <div className="grid gap-2.5">
            <Heading>{decide ? "Choose what the key can do" : r.granted ? "What the key can do" : "What the key could do"}</Heading>
            {cards}
            {decide && r.narrower && !r.toolAdminApproved && (
              <p className="type-read flex items-center gap-2 text-muted-foreground"><Route aria-hidden size={15} strokeWidth={1.75} className="shrink-0" />{narrowerReason(r.target).split(". ")[0]}.</p>
            )}
          </div>
          <ContextRow state={state} r={r} />
        </div>
      </Body>
      {decide ? (
        <ActionBar note={note}>
          <span className="inline-flex"><Button variant="outline" className="text-destructive"><X aria-hidden />Decline</Button></span>
          <span data-pic="button" className="inline-flex max-md:flex-1"><Button variant="approve" className="max-md:w-full"><Check aria-hidden />Approve narrower</Button></span>
        </ActionBar>
      ) : (
        <ActionBar note={note} />
      )}
    </>
  )
}

/** The whole screen. The wide frame is the desktop app. The compact frame is the phone: the open request with its Back row. */
export function PictureScreen({ state, compact }: Props) {
  const r = state.requests[0]
  if (compact) {
    return (
      <div className="flex h-full w-full flex-col bg-card [&_*]:[scrollbar-width:none]">
        {/* Copy of TopBar (shell/top-bar.tsx): it reads the store and the router. */}
        <header className="flex h-12 shrink-0 items-center gap-1 border-b px-1.5">
          <span className="grid size-11 place-items-center"><Menu aria-hidden size={16} strokeWidth={1.75} /></span>
          <p className="type-label min-w-0 flex-1 truncate px-1">Approvals</p>
          <span className="grid size-11 place-items-center"><PersonAvatar name={state.viewer} size={30} /></span>
        </header>
        <div className="border-b px-2 py-1">
          <Button variant="ghost"><ChevronLeft aria-hidden />Back</Button>
        </div>
        <Detail state={state} r={r} compact />
      </div>
    )
  }
  return (
    <div className="dusk flex h-full w-full">
      <Sidebar state={state} />
      <div className="my-2 mr-2 grid min-h-0 min-w-0 flex-1 grid-cols-[320px_minmax(0,1fr)] overflow-hidden rounded-panel border bg-card shadow-[0_1px_2px_#1018280f,0_12px_32px_-12px_#2a3a5a2e]">
        <ListPane state={state} r={r} />
        <div className="flex min-h-0 min-w-0 flex-col"><Detail state={state} r={r} /></div>
      </div>
    </div>
  )
}
