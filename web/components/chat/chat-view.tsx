"use client"
import { Hash, Plus } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import { Composer } from "./composer"
import { replyTo, type Offer } from "./keybot"
import { BotAvatar, Bubble, MessageView } from "./messages"
import { RequestForm } from "./request-form"
import { clockOf, isOpen } from "./rules"
import { EmptyState, SearchInput, SplitPage } from "@/components/domain/page"
import { PersonAvatar } from "@/components/domain/person"
import { Button } from "./touch"
import { ago, emptyDraft, messagesFor, presets, rolesOf, useStore } from "@/lib/store"
import type { Message, RequestDraft } from "@/lib/types"
import { cn } from "@/lib/utils"

const CHANNEL = "#security-review"
/** An edited form closed without sending. It lives while the tab does, so the form opens with it next time. */
let kept: RequestDraft | null = null
type Room = "Keybot" | typeof CHANNEL

/** A message typed in this session, with Keybot's reply. It lives in the page, not in the store. */
type Local = { id: string; at: string; from: "me" | "bot"; text: string; offer?: Offer }

function RoomIcon({ room, size = 40 }: { room: Room; size?: number }) {
  if (room === "Keybot") return <BotAvatar size={size} />
  return (
    <span aria-hidden className="grid shrink-0 place-items-center rounded-control bg-muted text-muted-foreground" style={{ width: size, height: size }}>
      <Hash size={size * 0.45} strokeWidth={1.75} />
    </span>
  )
}

export function ChatView() {
  const { state, dispatch } = useStore()
  const router = useRouter()
  const me = state.viewer
  const roles = rolesOf(me)
  const channelMessages = messagesFor(state, CHANNEL)
  // Security always has the channel. A tool admin sees it once it has a message.
  const seesChannel = roles.security || (roles.toolAdminOf.length > 0 && channelMessages.length > 0)
  const [picked, setPicked] = useState<Room>("Keybot")
  const room: Room = picked === CHANNEL && seesChannel ? CHANNEL : "Keybot"
  const [showDetail, setShowDetail] = useState(false)
  const [query, setQuery] = useState("")
  const [formOpen, setFormOpen] = useState(false)
  const [seed, setSeed] = useState<RequestDraft | null>(null)
  const [local, setLocal] = useState<Local[]>([])
  const scroller = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLElement | null>(null)

  const dmMessages = messagesFor(state, me)
  const messages: Message[] = room === "Keybot" ? dmMessages : channelMessages
  const openCount = (list: Message[]) => list.filter((m) => isOpen(state, m)).length

  // A draft from the try panel opens the form filled in.
  const open = formOpen || !!state.draft
  const initial = state.draft ?? seed ?? emptyDraft(me)
  const openForm = (draft: RequestDraft | null = null) => {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setSeed(draft ?? (kept?.requester === me ? kept : null))
    setFormOpen(true)
  }
  const openFor = (tool?: string) => openForm(tool ? { ...emptyDraft(me), tool } : null)
  const close = (edited?: RequestDraft) => {
    if (edited) kept = edited
    setFormOpen(false)
    setSeed(null)
    if (state.draft) dispatch({ type: "set_draft", draft: null })
  }

  const shown = room === "Keybot" ? local : []
  const last = messages.length + shown.length
  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollTop = el.scrollHeight
  }, [last, room, showDetail])

  const send = (text: string) => {
    const at = state.now
    const r = replyTo(text)
    setLocal((l) => [...l, { id: `me-${l.length}`, at, from: "me", text }, { id: `bot-${l.length}`, at, from: "bot", text: r.text, offer: r.offer }])
  }
  const doOffer = (o: Offer) => (o.kind === "form" ? openFor(o.tool) : router.push("/keys"))

  const rooms = ([{ id: "Keybot", list: dmMessages, line: "Asks, answers and reminders about API keys" }, ...(seesChannel ? [{ id: CHANNEL, list: channelMessages, line: "Emergency keys and their reviews" }] : [])] as { id: Room; list: Message[]; line: string }[]).filter((r) => {
    const q = query.trim().toLowerCase()
    return !q || r.id.toLowerCase().includes(q) || r.list.some((m) => m.text.toLowerCase().includes(q))
  })

  const list = (
    <>
      <div className="flex items-center justify-between gap-2 px-5 pt-[22px] pb-3">
        <h1 className="type-title">Chat</h1>
        <Button variant="outline" size="icon" aria-label="Request a key" data-tour="chat-new" data-request-opener onClick={() => openForm()}><Plus aria-hidden /></Button>
      </div>
      <div className="px-4 pb-3"><SearchInput value={query} onChange={setQuery} placeholder="Search chats" /></div>
      <nav aria-label="Conversations" data-tour="chat-rooms" className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {rooms.map((r) => {
          const lastLocal = r.id === "Keybot" ? local[local.length - 1] : undefined
          const lastMsg = lastLocal ?? r.list[r.list.length - 1]
          const count = openCount(r.list)
          return (
            <button
              key={r.id}
              type="button"
              aria-current={room === r.id}
              onClick={() => { setPicked(r.id); setShowDetail(true) }}
              className="motion-state flex w-full items-center gap-3 rounded-xl p-2.5 text-left hover:bg-muted aria-[current=true]:bg-muted"
            >
              <RoomIcon room={r.id} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="type-label truncate">{r.id}</span>
                  {lastMsg && <span className="type-meta shrink-0 text-muted-foreground">{clockOf(lastMsg.at)}</span>}
                </span>
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate text-muted-foreground">{lastMsg?.text ?? "No messages yet"}</span>
                  {count > 0 && <span className="type-tag grid size-5 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">{count}<span className="sr-only"> unanswered</span></span>}
                </span>
              </span>
            </button>
          )
        })}
        {rooms.length === 0 && <p className="px-3 py-6 text-center text-muted-foreground">No chat matches.</p>}
      </nav>
    </>
  )

  const days: { day: string; items: Message[] }[] = []
  for (const m of messages) {
    const d = m.at.slice(0, 10)
    if (days[days.length - 1]?.day !== d) days.push({ day: d, items: [] })
    days[days.length - 1].items.push(m)
  }
  const label = (iso: string) => {
    const a = ago(state, iso.slice(0, 10))
    return a === "today" ? "Today" : a.charAt(0).toUpperCase() + a.slice(1)
  }

  const detail = (
    <>
      <header className="flex items-center gap-3 border-b px-5 py-3 md:px-[34px]">
        <RoomIcon room={room} />
        <div className="min-w-0 flex-1">
          <h2 className="type-label truncate">{room}</h2>
          <p className="truncate text-muted-foreground">{room === "Keybot" ? "Asks, answers and reminders about API keys" : "Emergency keys and their reviews"}</p>
          {room === "Keybot" && <p className="type-meta truncate text-muted-foreground">In real use this is a Slack bot</p>}
        </div>
        <Button variant="outline" className="shrink-0" data-tour="chat-new" data-request-opener onClick={() => openForm()}><Plus aria-hidden />Request a key</Button>
      </header>
      <div ref={scroller} aria-label={room === "Keybot" ? "Chat with Keybot" : `Channel ${CHANNEL}`} role="log" data-tour={messages.length || shown.length ? "chat-log" : undefined} className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-4 md:px-[34px]">
        {messages.length === 0 && shown.length === 0 ? (
          <div data-tour="chat-start" className="my-auto">
            <EmptyState
              art="mailbox"
              title="No messages yet"
              description={room === "Keybot" ? "Start with one of these, or type a slash below." : "Emergency keys and their reviews show here."}
              action={room === "Keybot" && (
                <div className="flex flex-wrap justify-center gap-2">
                  {presets.slice(0, 3).map((p) => <Button key={p.id} variant="outline" onClick={() => openForm(p.draft)}>{p.title}</Button>)}
                </div>
              )}
            />
          </div>
        ) : (
          <div className="mt-auto space-y-6">
            {days.map((g) => (
              <section key={g.day} aria-label={label(g.items[0].at)} className="space-y-6">
                <div className="flex items-center gap-4 text-muted-foreground"><span className="h-px flex-1 bg-border" /><span className="type-meta">{label(g.items[0].at)}</span><span className="h-px flex-1 bg-border" /></div>
                {g.items.map((m) => <MessageView key={m.id} m={m} />)}
              </section>
            ))}
            {shown.map((l) =>
              l.from === "bot" ? (
                <Bubble key={l.id} time={clockOf(l.at)} text={l.text}>
                  {l.offer && <Button className="mt-2" variant="outline" onClick={() => doOffer(l.offer!)}>{l.offer.kind === "keys" ? "Open Keys" : l.offer.tool ? `Request a ${l.offer.tool} key` : "Request a key"}</Button>}
                </Bubble>
              ) : (
                <div key={l.id} className="flex gap-3">
                  <PersonAvatar name={me} size={36} />
                  <div className="min-w-0"><p className="flex items-baseline gap-2"><span className="type-label">{me}</span><span className="type-meta text-muted-foreground">{clockOf(l.at)}</span></p><p className={cn("mt-0.5 whitespace-pre-wrap [overflow-wrap:anywhere]")}>{l.text}</p></div>
                </div>
              ),
            )}
          </div>
        )}
      </div>
      {room === "Keybot" ? (
        <Composer onSend={send} onCommand={(cmd, tool) => (cmd === "newkey" ? openFor(tool) : router.push("/keys"))} />
      ) : (
        <p className="type-meta border-t px-5 py-3 pb-3 text-muted-foreground md:px-[34px]">This channel is read only. Act on a message in its own card.</p>
      )}
    </>
  )

  return (
    <>
      <SplitPage list={list} detail={detail} showDetail={showDetail} onBack={() => setShowDetail(false)} listWidth={348} />
      {open && <RequestForm
          returnFocus={() => {
            // The opener may be gone (Home sent us here with a draft) or hidden: use the visible Request a key button.
            const o = opener.current
            if (o?.isConnected && o.offsetParent) return o
            return [...document.querySelectorAll<HTMLElement>("[data-request-opener]")].find((b) => b.offsetParent) ?? null
          }}
          initial={initial} onClose={close} onDone={() => { kept = null; setFormOpen(false); setSeed(null); setPicked("Keybot"); setShowDetail(true) }} />}
    </>
  )
}
