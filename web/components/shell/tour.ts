import { driver, type DriveStep } from "driver.js"
import "driver.js/dist/driver.css"

const SEEN = "keyset-tour"

// The first match that is on screen wins, so one list serves the desktop sidebar and the phone top bar.
const steps: { at: string; title: string; text: string }[] = [
  { at: "sample", title: "Start with a sample", text: "Each card fills in a request for you. You check it before it goes." },
  { at: "menu", title: "Everything else is here", text: "Chat, Approvals, Keys and Claims are in this menu." },
  { at: "chat", title: "Ask in Chat", text: "Say what you need. Keybot sends the request to the right person." },
  { at: "approvals", title: "Decide in Approvals", text: "See what the key could do, then approve or decline." },
  { at: "keys", title: "Find any key", text: "Each key shows its owner, its last use and its end date." },
  { at: "account", title: "Change who you are", text: "Ask as one person, then switch here and approve as the next one." },
  { at: "demo", title: "Skip time, or start again", text: "Jump to the next key reminder, or let Yuki Tanaka leave. The clock and the data are made up. You can open this tour again here." },
]
const find = (at: string) => [...document.querySelectorAll(`[data-tour="${at}"]`)].find((el) => el.getClientRects().length > 0)

/** A pointer that glides from step to step. driver.js has no such part. */
function pointer(still: boolean) {
  const el = document.createElement("div")
  el.className = "tour-pointer"
  el.setAttribute("aria-hidden", "true")
  el.innerHTML = '<i></i><svg viewBox="0 0 24 24" width="30" height="30"><path d="M5 3.2 19.4 10a.9.9 0 0 1-.1 1.7l-5.7 1.7-2.5 5.4a.9.9 0 0 1-1.7-.2L4 4.2a.8.8 0 0 1 1-1Z" fill="#14161b" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>'
  let last = `translate(${innerWidth / 2}px, ${innerHeight * 0.7}px)`
  let target: Element | undefined
  return {
    el,
    moveTo(layer: Element, next: Element) {
      if (el.parentElement !== layer) layer.append(el)
      const r = next.getBoundingClientRect()
      const to = `translate(${r.left + Math.min(r.width * 0.62, r.width - 14)}px, ${r.top + r.height * 0.56}px)`
      const glide = next !== target && !still
      target = next
      el.style.transform = to
      if (glide) {
        el.animate([{ transform: last }, { transform: to }], { duration: 650, easing: "cubic-bezier(0.3, 0.7, 0.1, 1)" })
        el.firstElementChild?.animate([{ opacity: 0, transform: "scale(0.3)" }, { opacity: 0.9, transform: "scale(0.5)", offset: 0.2 }, { opacity: 0, transform: "scale(1.5)" }], { duration: 700, delay: 620, easing: "ease-out" })
      }
      last = to
    },
  }
}

/** Starts the tour on Home. Returns a function that stops it without marking it as seen. */
export function startTour() {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches
  const hand = pointer(still)
  const here = steps.flatMap((s): DriveStep[] => {
    const element = find(s.at)
    return element ? [{ element, popover: { title: s.title, description: s.at === "menu" && !find("demo") ? `${s.text} The clock, to skip time or let Yuki Tanaka leave, and Reset the demo are in it too.` : s.text, side: "right", align: "start" } }] : []
  })
  const tour = driver({
    steps: here,
    animate: !still,
    smoothScroll: !still,
    duration: 450,
    overlayColor: "#10182b",
    overlayOpacity: 0.5,
    overlayClickBehavior: "none",
    stagePadding: 6,
    stageRadius: 12,
    popoverOffset: 14,
    popoverClass: "tour",
    disableActiveInteraction: true,
    showButtons: ["previous", "next"],
    showProgress: true,
    progressText: "{{current}} of {{total}}",
    nextBtnText: "Next",
    prevBtnText: "Back",
    doneBtnText: "Try it",
    onPopoverRender: (popover) => {
      if (tour.isLastStep()) return
      const skip = document.createElement("button")
      skip.type = "button"
      skip.className = "tour-skip"
      skip.textContent = "Skip"
      skip.addEventListener("click", finish)
      popover.footerButtons.prepend(skip)
    },
    onPopoverPositioned: (popover, { state }) => {
      if (popover.wrapper.parentElement && state.activeElement) hand.moveTo(popover.wrapper.parentElement, state.activeElement)
    },
    onDestroyStarted: () => finish(),
  })
  function finish() {
    localStorage.setItem(SEEN, "1")
    stop()
  }
  function stop() {
    hand.el.remove()
    tour.destroy()
  }
  tour.drive()
  return stop
}

export const tourSeen = () => localStorage.getItem(SEEN) !== null
export const forgetTour = () => localStorage.removeItem(SEEN)
