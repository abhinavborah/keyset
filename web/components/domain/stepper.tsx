import { Check, KeyRound } from "lucide-react"

import { PersonAvatar } from "./person"
import { stepsFor } from "./record"
import { When } from "./when"
import type { AccessRequest } from "@/lib/types"
import { cn } from "@/lib/utils"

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
 * (normal, reuse, emergency) stays in one place.
 */
export function Stepper({ request, className }: { request: AccessRequest; className?: string }) {
  const { steps, at, failed } = stepsFor(request)
  const sub = (i: number, who: string) => {
    if (i === 0) return <When iso={request.submittedAt} />
    if (i === at && request.stageSince) return <>{failed ? "" : request.targetTime ? `By ${request.targetTime}` : <When iso={request.stageSince} />}</>
    if (i < at) return who
    return who || ""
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
            <p className={cn("type-label mt-1.5 truncate", !current && !done && "text-muted-foreground", failed && current && "text-bad")}>{label}</p>
            <p className="type-meta truncate text-muted-foreground">{sub(i, who)}</p>
          </li>
        )
      })}
    </ol>
  )
}
