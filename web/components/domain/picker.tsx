"use client"
import { ChevronDown } from "lucide-react"
import { useId, useState } from "react"

import { PersonAvatar } from "./person"
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { score } from "@/lib/search"
import { people, rolesOf } from "@/lib/store"
import { cn } from "@/lib/utils"

export type PickerOption = { value: string; icon?: React.ReactNode; detail?: string; words?: string }

/** People who work here as options. Pass state.left so a person who left in the app is not offered. The search also finds them by team, role and the tools they run. */
export const personOptions = (without?: string, left: string[] = []): PickerOption[] =>
  people
    .filter((p) => p.status === "active" && p.name !== without && !left.includes(p.name))
    .map((p) => ({ value: p.name, icon: <PersonAvatar name={p.name} size={26} />, detail: `${p.role}, ${p.team}`, words: rolesOf(p.name).toolAdminOf.join(" ") }))

/** A select with a search field, for any list too long to read at a glance. Use Select for short lists. */
export function Picker({ value, onChange, onClose, options, placeholder, search, className, ...props }: {
  value: string
  onChange: (v: string) => void
  onClose?: () => void
  options: PickerOption[]
  placeholder: string
  search: string
} & Omit<React.ComponentProps<"button">, "value" | "onChange" | "children">) {
  const [open, setOpen] = useState(false)
  const listId = useId()
  const set = (o: boolean) => { setOpen(o); if (!o) onClose?.() }
  const chosen = options.find((o) => o.value === value)
  return (
    <Popover modal open={open} onOpenChange={set}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          className={cn("motion-state flex h-9 w-full items-center gap-2 rounded-control border border-input bg-card py-1 pr-2 pl-2.5 text-left shadow-control hover:border-foreground/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:border-destructive max-md:min-h-11", className)}
          {...props}
        >
          {chosen?.icon && <span className="grid shrink-0 place-items-center *:max-h-6">{chosen.icon}</span>}
          <span className={cn("min-w-0 flex-1 truncate", !value && "text-muted-foreground")}>{value || placeholder}</span>
          <ChevronDown aria-hidden size={16} strokeWidth={1.75} className="shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent id={listId} align="start" className="w-[max(var(--radix-popover-trigger-width),16rem)] max-w-[calc(100vw-1.5rem)] p-0">
        <Command filter={score} defaultValue={value ? textOf(chosen) : undefined}>
          <CommandInput placeholder={search} />
          <CommandList className="max-h-64 p-1">
            <CommandEmpty>Nothing matches.</CommandEmpty>
            {options.map((o) => (
              <CommandItem key={o.value} value={textOf(o)} data-checked={o.value === value} onSelect={() => { onChange(o.value); set(false) }} className="gap-2.5 max-md:min-h-11">
                {o.icon}
                <span className="min-w-0 flex-1">
                  <span className="type-label block truncate">{o.value}</span>
                  {o.detail && <span className="type-meta block truncate text-muted-foreground">{o.detail}</span>}
                </span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

const textOf = (o?: PickerOption) => (o ? [o.value, o.detail, o.words].filter(Boolean).join(" ") : "")
