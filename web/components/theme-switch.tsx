"use client"
import { Monitor, Moon, Sun } from "lucide-react"
import { useLayoutEffect, useSyncExternalStore } from "react"

import { cn } from "@/lib/utils"
import { THEME_KEY, type ThemeMode } from "./theme-script"

declare global { interface Window { __applyTheme?: () => void } }

const MODES = [["system", "System", Monitor], ["light", "Light", Sun], ["dark", "Dark", Moon]] as const

function read(): ThemeMode {
  try {
    const t = localStorage.getItem(THEME_KEY)
    return t === "light" || t === "dark" ? t : "system"
  } catch { return "system" }
}

const listeners = new Set<() => void>()
const subscribe = (cb: () => void) => {
  listeners.add(cb)
  addEventListener("storage", cb)
  return () => { listeners.delete(cb); removeEventListener("storage", cb) }
}

/** System, Light, Dark. "onDark" is for the landing footer, which is always dark. */
export function ThemeSwitch({ onDark, className }: { onDark?: boolean; className?: string }) {
  // The server HTML shows System. React swaps in the stored mode right after it hydrates.
  const mode = useSyncExternalStore(subscribe, read, () => "system" as ThemeMode)
  // In development React can clear the class on <html> when it remounts. This puts it back and does nothing in production.
  useLayoutEffect(() => window.__applyTheme?.(), [])
  const pick = (m: ThemeMode) => {
    try { if (m === "system") localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, m) } catch {}
    window.__applyTheme?.()
    listeners.forEach((l) => l())
  }
  return (
    <div role="group" aria-label="Colour theme" className={cn("flex gap-0.5 rounded-control p-0.5", onDark ? "bg-white/10" : "bg-muted", className)}>
      {MODES.map(([m, label, Icon]) => (
        <button
          key={m}
          type="button"
          aria-pressed={mode === m}
          onClick={() => pick(m)}
          className={cn(
            "motion-state type-meta flex h-8 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-[8px] px-1.5 max-md:h-11",
            onDark
              ? "text-white/80 hover:text-white aria-pressed:bg-white aria-pressed:text-[#14161b]"
              : "text-muted-foreground hover:text-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-card",
          )}
        >
          <Icon aria-hidden size={14} strokeWidth={1.75} className="shrink-0" />{label}
        </button>
      ))}
    </div>
  )
}
