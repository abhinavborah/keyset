import { Check, KeyRound, Send } from "lucide-react"

import { PersonAvatar } from "./person"
import { stepsFor } from "./record"
import { When } from "./when"
import type { AccessRequest } from "@/lib/types"
import { cn } from "@/lib/utils"

const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** The person behind a step, when there is one. */
function actorOf(r: AccessRequest, label: string) {
  if (label === "Asked") return r.requester
  if (label === "Tool admin") return r.toolAdmin
  if (label === "Security" || label === "Security review") return r.security
  if (label === "Key owner") return ""
  return ""
}

/**
 * Where a request is: one stage per person, joined by a line. Done stages show a check, the current stage a ringed avatar,
 * later stages a faded avatar. Under each stage: its time, or the person it waits on. The steps come from stepsFor, so the path
 * (normal, reuse, emergency) stays in one place. Use `draft` for a request that is not sent yet: upright, for a narrow pane.
 */
export function Stepper({ request, draft, className }: { request: AccessRequest; draft?: boolean; className?: string }) {
  const { steps, at, failed } = stepsFor(request)
  const sub = (i: number, who: string) => {
    if (i === 0) return <When iso={request.submittedAt} />
    if (i === at && request.stageSince) return <>{failed ? "" : request.targetTime && i < steps.length - 1 ? upperFirst(request.targetTime) : <When iso={request.stageSince} />}</>
    if (i < at) return who
    return who || ""
  }
  if (draft) {
    return (
      <ol aria-label="Steps after you send it" className={className}>
        {steps.map((label, i) => {
          const who = i === 0 ? "" : actorOf(request, label)
          const time = label === "Tool admin" ? request.targetTime : ""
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
        const who = actorOf(request, label)
        const done = i < at || (i === at && i === steps.length - 1 && !failed)
        const current = i === at && !done
        return (
          <li key={label} className="min-w-0 flex-1" aria-current={current ? "step" : undefined}>
            <div className="flex items-center gap-2.5">
              {done ? (
                <span aria-hidden className="grid size-[26px] shrink-0 place-items-center rounded-full bg-ok-bg text-ok"><Check size={14} strokeWidth={1.75} /></span>
              ) : who ? (
                <span aria-hidden className={cn("rounded-full", current ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : "opacity-65")}><PersonAvatar name={who} size={26} /></span>
              ) : (
                <span aria-hidden className={cn("grid size-[26px] shrink-0 place-items-center rounded-full bg-muted text-muted-foreground", current && "ring-2 ring-primary ring-offset-2 ring-offset-background", failed && current && "bg-bad-bg text-bad ring-destructive")}><KeyRound size={13} strokeWidth={1.75} /></span>
              )}
              <span aria-hidden className={cn("mr-2.5 h-[1.5px] flex-1", done ? "bg-primary" : "bg-border", i === steps.length - 1 && "invisible")} />
            </div>
            <p className={cn("type-label mt-1.5 pr-1", !current && !done && "text-muted-foreground", failed && current && "text-bad")}>{label}</p>
            <p className="type-meta pr-3 text-pretty text-muted-foreground max-sm:hidden">{sub(i, who)}</p>
          </li>
        )
      })}
    </ol>
  )
}
