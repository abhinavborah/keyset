"use client"
import { Check, KeyRound, Send } from "lucide-react"

import { PersonAvatar } from "./person"
import { stepsFor } from "./record"
import { TARGET_HOURS } from "@/lib/core/rules.ts"
import { addHours, nextWorkingDay, parseIso } from "@/lib/core/time.ts"
import { useStore } from "@/lib/store"
import type { AccessRequest } from "@/lib/types"
import { cn } from "@/lib/utils"

/** Fields the core adds to a request. They are optional here, so this file works before and after that change. */
type Moved = { movedFrom?: string; reviewDueAt?: string }

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
/** "13:00" for today, "Tue 09:00" for another day. */
const clock = (now: string, iso: string) => (iso.slice(0, 10) === now.slice(0, 10) ? iso.slice(11, 16) : `${DAYS[parseIso(iso).getUTCDay()]} ${iso.slice(11, 16)}`)

/** When the person who has the request must answer. The same limits as the rules that move a request on. */
function answerBy(r: AccessRequest): string {
  if (r.status === "emergency_ended") return nextWorkingDay(r.stageSince)
  const hours = r.status === "with_key_owner" ? TARGET_HOURS["2"] : r.status === "with_oncall_admin" ? TARGET_HOURS["Emergency plus admin approval"] : TARGET_HOURS[r.tier]
  return hours ? addHours(r.stageSince, hours) : ""
}

/** The day the security review is due: set by the core when it is known, else the next working day after the key ends. */
const reviewDue = (r: AccessRequest) => (r as AccessRequest & Moved).reviewDueAt || nextWorkingDay(r.expiresAt || r.stageSince)

const DECISIONS = ["Tool admin", "On-call admin", "Security", "Key owner"]

/** The person behind a step, when there is one. */
function actorOf(r: AccessRequest, label: string) {
  if (label === "Asked") return r.requester
  if (label === "Tool admin" || label === "On-call admin") return r.toolAdmin
  if (label === "Security" || label === "Security review") return r.security
  if (label === "Key owner") return ""
  return ""
}

/**
 * Where a request is: one stage per person, joined by a line. Done stages show a check, the current stage a ringed avatar,
 * later stages a faded avatar. Under each stage: its time, or the person it waits on. The steps come from stepsFor, so the path
 * (normal, reuse, emergency) stays in one place. Use `draft` for a request that is not sent yet: upright, for a narrow pane.
 */
export function Stepper(props: { request: AccessRequest; draft?: boolean; className?: string }) {
  const { state } = useStore()
  return <StepperView {...props} viewer={state.viewer} now={state.now} />
}

/** The same stepper from plain values, for a page that has no store. */
export function StepperView({ request, draft, className, viewer, now }: { request: AccessRequest; draft?: boolean; className?: string; viewer: string; now: string }) {
  const { steps, at, failed } = stepsFor(request)
  const movedFrom = (request as AccessRequest & Moved).movedFrom
  /** Lines under a step. The current step names who it waits on, the time to answer by and, after a move, who did not answer. */
  const lines = (i: number, label: string, who: string, done: boolean, current: boolean): string[] => {
    if (i === 0) return [clock(now, request.submittedAt)]
    if (label === "Security review") {
      const by = `Review by ${clock(now, reviewDue(request))}`
      return done ? [who] : current ? [who, by].filter(Boolean) : [by]
    }
    if (current && DECISIONS.includes(label) && request.waitingOn) {
      const by = answerBy(request)
      return [request.waitingOn === viewer ? "" : request.waitingOn, by ? `By ${clock(now, by)}` : "", movedFrom ? `Moved from ${movedFrom}, no answer` : ""].filter(Boolean)
    }
    if (current && label === "Key live" && request.expiresAt) return [`Ends ${clock(now, request.expiresAt)}`]
    if (current && request.stageSince && !failed) return [clock(now, request.stageSince)]
    return [who]
  }
  if (draft) {
    return (
      <ol aria-label="Steps after you send it" className={className}>
        {steps.map((label, i) => {
          const who = i === 0 ? "" : actorOf(request, label)
          const time = label === "Tool admin" || label === "On-call admin" ? request.targetTime : ""
          return (
            <li key={label} className="relative flex min-h-[52px] gap-3 last:min-h-0 before:absolute before:top-[30px] before:bottom-1 before:left-[13px] before:w-px before:bg-border last:before:hidden">
              {who ? <PersonAvatar name={who} size={26} /> : (
                <span aria-hidden className="grid size-[26px] shrink-0 place-items-center rounded-full border bg-card text-muted-foreground">
                  {i === 0 ? <Send size={12} strokeWidth={1.75} /> : i === steps.length - 1 ? <KeyRound size={13} strokeWidth={1.75} /> : <Check size={13} strokeWidth={1.75} />}
                </span>
              )}
              <div className="min-w-0 pt-0.5">
                <p className="type-label">{i === 0 ? "You send it" : label}</p>
                {(who || time) && <p className="type-meta text-muted-foreground">{[who, time].filter(Boolean).join(", ")}</p>}
              </div>
            </li>
          )
        })}
      </ol>
    )
  }
  return (
    <ol aria-label="Progress" className={cn("flex", className)}>
      {steps.map((label, i) => {
        const done = i < at || (i === at && i === steps.length - 1 && !failed)
        const current = i === at && !done
        const deciding = current && DECISIONS.includes(label) && !!request.waitingOn
        const who = deciding ? request.waitingOn : actorOf(request, label)
        const text = lines(i, label, who, done, current).filter(Boolean)
        return (
          <li key={label} className={cn("min-w-0 flex-1", current && "max-sm:flex-[1.6]")} aria-current={current ? "step" : undefined}>
            <div className="flex items-center gap-2.5">
              {done ? (
                <span aria-hidden className="pop grid size-[26px] shrink-0 place-items-center rounded-full bg-ok-bg text-ok" style={{ animationDelay: `${i * 140}ms` }}><Check size={14} strokeWidth={1.75} /></span>
              ) : who ? (
                <span aria-hidden className={cn("rounded-full", current ? "halo ring-2 ring-primary ring-offset-2 ring-offset-background" : "opacity-65")}><PersonAvatar name={who} size={26} /></span>
              ) : (
                <span aria-hidden className={cn("grid size-[26px] shrink-0 place-items-center rounded-full bg-muted text-muted-foreground", current && "ring-2 ring-primary ring-offset-2 ring-offset-background", failed && current && "bg-bad-bg text-bad ring-destructive")}><KeyRound size={13} strokeWidth={1.75} /></span>
              )}
              <span aria-hidden className={cn("mr-2.5 h-[1.5px] flex-1", done ? "draw bg-primary" : "bg-border", i === steps.length - 1 && "invisible")} style={done ? { animationDelay: `${120 + i * 140}ms` } : undefined} />
            </div>
            <p className={cn("type-label mt-1.5 pr-1", !current && !done && "text-muted-foreground", failed && current && "text-bad")}>{deciding && request.waitingOn === viewer ? "You decide" : label}</p>
            {text.map((t, n) => (
              <p key={n} className={cn("type-meta pr-3 text-pretty break-words text-muted-foreground", !current && "max-sm:hidden", current && n > 0 && t.startsWith("Moved") && "text-wait")}>{t}</p>
            ))}
          </li>
        )
      })}
    </ol>
  )
}
