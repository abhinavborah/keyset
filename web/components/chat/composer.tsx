"use client"
import { ArrowUp, KeyRound, PenLine } from "lucide-react"
import { useId, useRef, useState } from "react"

import { COMMANDS, parseCommand, toolNamed, type Command } from "./keybot"
import { Button } from "./touch"
import { Kbd } from "@/components/ui/kbd"
import { cn } from "@/lib/utils"

const icons = { newkey: PenLine, mykeys: KeyRound }

/** A real text box. Enter sends, Shift Enter adds a line, "/" opens the command menu. */
export function Composer({ onSend, onCommand }: { onSend: (text: string) => void; onCommand: (cmd: Command, tool?: string) => void }) {
  const [text, setText] = useState("")
  const [hint, setHint] = useState("")
  const [active, setActive] = useState(0)
  const [dismissed, setDismissed] = useState(false)
  const ref = useRef<HTMLTextAreaElement>(null)
  const menuId = useId()

  const typed = text.startsWith("/") ? text.slice(1).toLowerCase().replace(/\s+/g, "") : null
  const items = typed === null ? [] : COMMANDS.filter((c) => c.slug.startsWith(typed))
  const menuOpen = items.length > 0 && !dismissed

  const clear = () => { setText(""); setHint(""); setActive(0); setDismissed(false) }
  const run = (cmd: Command, arg = "") => {
    const tool = cmd === "newkey" ? toolNamed(arg) : undefined
    if (cmd === "newkey" && arg && !tool) return setHint(`No tool called "${arg}". Choose one in the form.`)
    clear()
    onCommand(cmd, tool)
  }
  const submit = () => {
    const t = text.trim()
    if (!t) return
    if (t.startsWith("/")) {
      const c = parseCommand(t)
      if (c) return run(c.cmd, c.arg)
      return setHint("Keybot knows /new key and /my keys.")
    }
    clear()
    onSend(t)
  }
  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return
    if (menuOpen && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault()
      setActive((a) => (a + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length)
    } else if (menuOpen && e.key === "Escape") {
      e.preventDefault()
      setDismissed(true)
    } else if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      if (menuOpen) run(items[Math.min(active, items.length - 1)].slug)
      else submit()
    }
  }

  return (
    <div data-tour="chat-composer" className="relative px-5 pt-1 pb-4 md:px-[34px]">
      {menuOpen && (
        <ul id={menuId} role="listbox" aria-label="Commands" className="absolute bottom-full left-5 z-10 mb-1 w-64 rounded-xl border bg-popover p-1 shadow-card md:left-[34px]">
          {items.map((c, i) => {
            const Icon = icons[c.slug]
            return (
              <li key={c.slug} id={`${menuId}-${c.slug}`} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  tabIndex={-1}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => { run(c.slug); ref.current?.focus() }}
                  className={cn("motion-state flex w-full items-center gap-2.5 rounded-control px-2.5 py-2 text-left", i === active && "bg-muted")}
                >
                  <Icon aria-hidden className="size-4 text-muted-foreground" />
                  <span className="min-w-0"><span className="type-label block">{c.label}</span><span className="type-meta block text-muted-foreground">{c.hint}</span></span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <div className="rounded-xl border bg-card shadow-card focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
        <textarea
          ref={ref}
          rows={1}
          aria-label="Message Keybot"
          aria-controls={menuOpen ? menuId : undefined}
          aria-activedescendant={menuOpen ? `${menuId}-${items[Math.min(active, items.length - 1)].slug}` : undefined}
          placeholder="Message Keybot"
          value={text}
          onChange={(e) => { setText(e.target.value); setHint(""); setActive(0); setDismissed(false) }}
          onKeyDown={onKey}
          className="block max-h-40 min-h-[44px] w-full resize-none bg-transparent px-3.5 pt-3 pb-1 outline-none field-sizing-content placeholder:text-muted-foreground"
        />
        <div className="flex items-center gap-1.5 p-2 pt-1">
          {COMMANDS.map((c) => {
            const Icon = icons[c.slug]
            return (
              <Button key={c.slug} type="button" variant="ghost" size="sm" onClick={() => run(c.slug)}><Icon aria-hidden />{c.label}</Button>
            )
          })}
          <span className="type-meta ml-auto hidden text-muted-foreground md:inline"><Kbd>Enter</Kbd> to send</span>
          <Button type="button" size="icon" className="ml-auto md:ml-0" aria-label="Send message" disabled={!text.trim()} onClick={submit}><ArrowUp aria-hidden /></Button>
        </div>
      </div>
      {hint && <p role="status" className="type-meta mt-1.5 text-muted-foreground">{hint}</p>}
    </div>
  )
}
