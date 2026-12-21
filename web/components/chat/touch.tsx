import * as React from "react"

import { Button as Base } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** The shared button, at least 44 px high (and wide) on a phone. */
export function Button({ className, ...props }: React.ComponentProps<typeof Base>) {
  return <Base className={cn("max-md:min-h-11 max-md:min-w-11", className)} {...props} />
}
