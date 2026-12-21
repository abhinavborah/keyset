import { Check, TriangleAlert, X } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * What a grant can and cannot do. can gets check icons, cannot gets x icons in a quieter text.
 * warn marks the items, by position, that need care. Icons are decorative, the words carry the meaning.
 */
export function CheckList({ can, cannot = [], warn = [], className }: { can: React.ReactNode[]; cannot?: React.ReactNode[]; warn?: boolean[]; className?: string }) {
  return (
    <ul className={cn("grid gap-[7px]", className)}>
      {can.map((c, i) => {
        const Icon = warn[i] ? TriangleAlert : Check
        return <li key={i} className="flex items-start gap-2"><Icon aria-hidden strokeWidth={1.75} className={cn("mt-[3px] size-[15px] shrink-0", warn[i] ? "text-no" : "text-yes")} /><span className="min-w-0 [overflow-wrap:anywhere]">{c}</span></li>
      })}
      {cannot.map((c, i) => (
        <li key={`n${i}`} className="flex items-start gap-2 text-muted-foreground"><X aria-hidden strokeWidth={1.75} className="mt-[3px] size-[15px] shrink-0 text-no" /><span className="min-w-0 [overflow-wrap:anywhere]"><span className="sr-only">Cannot: </span>{c}</span></li>
      ))}
    </ul>
  )
}
