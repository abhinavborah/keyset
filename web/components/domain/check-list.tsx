import { Check, TriangleAlert, X } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * What a grant can and cannot do. can gets check icons, cannot gets x icons in a quieter text.
 * tone="warn" turns every item into a warning (for a broad grant). Icons are decorative, the words carry the meaning.
 */
export function CheckList({ can, cannot = [], tone = "ok", className }: { can: React.ReactNode[]; cannot?: React.ReactNode[]; tone?: "ok" | "warn"; className?: string }) {
  const Icon = tone === "warn" ? TriangleAlert : Check
  return (
    <ul className={cn("grid gap-[7px]", className)}>
      {can.map((c, i) => (
        <li key={i} className="flex items-start gap-2"><Icon aria-hidden strokeWidth={1.75} className={cn("mt-[3px] size-[15px] shrink-0", tone === "warn" ? "text-no" : "text-yes")} /><span>{c}</span></li>
      ))}
      {cannot.map((c, i) => (
        <li key={`n${i}`} className="flex items-start gap-2 text-muted-foreground"><X aria-hidden strokeWidth={1.75} className="mt-[3px] size-[15px] shrink-0 text-no" /><span><span className="sr-only">Cannot: </span>{c}</span></li>
      ))}
    </ul>
  )
}
