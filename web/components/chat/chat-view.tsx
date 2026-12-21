"use client"
import { useEffect, useRef, useState } from "react"

import { MessageView } from "./messages"
import { RequestForm } from "./request-form"
import { isOpen } from "./rules"
import { EmptyState, PageHeader } from "@/components/domain/page"
import { LedgerList } from "@/components/domain/ledger"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { emptyDraft, messagesFor, rolesOf, tools, useStore } from "@/lib/store"
import type { RequestDraft } from "@/lib/types"

const CHANNEL = "#security-review"
type Room = "Keybot" | typeof CHANNEL

export function ChatView() {
  const { state, dispatch } = useStore()
  const me = state.viewer
  const roles = rolesOf(me)
  const seesChannel = roles.security || roles.toolAdminOf.length > 0
  const [picked, setPicked] = useState<Room>("Keybot")
  const room: Room = picked === CHANNEL && seesChannel ? CHANNEL : "Keybot"
  const [formOpen, setFormOpen] = useState(false)
  const [seed, setSeed] = useState<RequestDraft | null>(null)
  const [text, setText] = useState("")
  const [hint, setHint] = useState("")
  const endRef = useRef<HTMLDivElement>(null)

  const dmMessages = messagesFor(state, me)
  const channelMessages = messagesFor(state, CHANNEL)
  const messages = room === "Keybot" ? dmMessages : channelMessages
  const dmOpen = dmMessages.filter((m) => isOpen(state, m)).length
  const channelOpen = seesChannel ? channelMessages.filter((m) => isOpen(state, m)).length : 0
  // The same review can sit in the DM and the channel: count it once.
  const total = new Set([...dmMessages, ...(seesChannel ? channelMessages : [])].filter((m) => isOpen(state, m)).map((m) => m.requestId ?? m.id)).size

  // A draft from the try panel opens the form filled in.
  const open = formOpen || !!state.draft
  const initial = state.draft ?? seed ?? emptyDraft(me)
  const openForm = (tool = "") => {
    setSeed(tool ? { ...emptyDraft(me), tool } : null)
    setFormOpen(true)
  }
  const close = () => {
    setFormOpen(false)
    setSeed(null)
    if (state.draft) dispatch({ type: "set_draft", draft: null })
  }

  const lastCount = useRef(messages.length)
  useEffect(() => {
    if (messages.length > lastCount.current) endRef.current?.scrollIntoView({ block: "nearest" })
    lastCount.current = messages.length
  }, [messages.length])

  const send = (e: React.FormEvent) => {
    e.preventDefault()
    const t = text.trim()
    if (!t) return
    const m = t.match(/^\/newkey(?:\s+(.*))?$/i)
    if (!m) return setHint("Keybot only takes /newkey for now. Type /newkey and a tool name, or press Request a key.")
    const name = (m[1] ?? "").trim().toLowerCase()
    const tool = tools.find((x) => x.toLowerCase() === name) ?? (name ? tools.find((x) => x.toLowerCase().startsWith(name)) : undefined)
    setHint(name && !tool ? `No tool called "${m[1]}". Choose one in the form.` : "")
    setText("")
    openForm(tool)
  }

  const rooms: { id: Room; label: string; count: number }[] = [{ id: "Keybot", label: "Keybot", count: dmOpen }, ...(seesChannel ? [{ id: CHANNEL as Room, label: CHANNEL, count: channelOpen }] : [])]

  return (
    <>
      <PageHeader
        title={total > 0 ? `${total} ${total === 1 ? "item needs" : "items need"} your answer` : "Nothing in chat needs your answer"}
        description="Ask Keybot for a key and follow the outcome here. Answers to Keybot also come here."
        actions={<Button onClick={() => openForm()}>Request a key</Button>}
      />
      <div className="grid gap-x-8 gap-y-4 md:grid-cols-[13rem_minmax(0,1fr)]">
        <nav aria-label="Conversations" className="grid grid-cols-2 gap-1 self-start md:grid-cols-1">
          {rooms.map((r) => (
            <button
              key={r.id}
              type="button"
              aria-current={room === r.id}
              onClick={() => setPicked(r.id)}
              className="motion-state flex min-h-[38px] items-baseline justify-between gap-2 rounded-control px-3 py-2 text-left hover:bg-muted aria-[current=true]:bg-sidebar-accent aria-[current=true]:font-[530]"
            >
              <span className="truncate">{r.label}</span>
              {r.count > 0 && <span className="type-id text-foreground">{r.count}<span className="sr-only"> unanswered</span></span>}
            </button>
          ))}
        </nav>

        <section aria-label={room === "Keybot" ? "Chat with Keybot" : `Channel ${CHANNEL}`} className="min-w-0">
          {messages.length === 0 ? (
            <EmptyState title="No messages yet" description={room === "Keybot" ? "Type /newkey below or press Request a key. Keybot answers here." : "Emergency keys and their reviews show here."} />
          ) : (
            <LedgerList className="border-t-0">
              {messages.map((m) => <MessageView key={m.id} m={m} />)}
            </LedgerList>
          )}
          <div ref={endRef} />
          {room === "Keybot" ? (
            <form onSubmit={send} className="sticky bottom-0 mt-4 space-y-1.5 border-t bg-background py-3">
              <div className="flex gap-2">
                <Input aria-label="Message Keybot" placeholder="Message Keybot, or type /newkey" value={text} onChange={(e) => { setText(e.target.value); setHint("") }} autoComplete="off" />
                <Button type="submit" variant="outline">Send</Button>
              </div>
              {hint && <p role="status" className="type-meta text-muted-foreground">{hint}</p>}
            </form>
          ) : (
            <p className="type-meta mt-4 border-t pt-3 text-muted-foreground">This channel is read only. Act on a message in its own card.</p>
          )}
        </section>
      </div>
      {open && <RequestForm initial={initial} onClose={close} onDone={() => { setFormOpen(false); setSeed(null); setPicked("Keybot") }} />}
    </>
  )
}
