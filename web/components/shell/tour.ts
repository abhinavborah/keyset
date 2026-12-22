import { driver, type DriveStep } from "driver.js"
import "driver.js/dist/driver.css"
import { MAX_STEPS, tourSteps } from "./tour-steps"

// "keyset-tour" set means: offer no tours. "keyset-tours" lists the pages whose tour was already offered.
const SEEN = "keyset-tour"
const OFFERED = "keyset-tours"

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

/** Starts the tour of a page. `page` is the path key, for example "/keys". Returns a function that stops it. */
export function startTour(page = "/home") {
  const list = tourSteps[page]
  if (!list) return () => {}
  const home = page === "/home"
  // The first match that is on screen wins, so one list serves the desktop sidebar and the phone top bar.
  const from = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : undefined
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches
  const hand = pointer(still)
  const here = list.flatMap((s): DriveStep[] => {
    const element = find(s.at)
    return element ? [{ element, popover: { title: s.title, description: home && s.at === "menu" && !find("demo") ? `${s.text} The clock, to skip time or let Yuki Tanaka leave, and Reset the demo are in it too.` : s.text, side: s.side ?? "right", align: "start" } }] : []
  }).slice(0, home ? undefined : MAX_STEPS)
  if (here.length === 0) return () => {}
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
    showButtons: ["previous", "next", "close"],
    showProgress: true,
    progressText: "{{current}} of {{total}}",
    nextBtnText: "Next",
    prevBtnText: "Back",
    doneBtnText: home ? "Try it" : "Done",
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
    stop()
  }
  function stop() {
    hand.el.remove()
    tour.destroy()
    // The button that opened the tour may be gone (the phone menu closes), so the focus then goes to the page menu.
    const back = from?.isConnected ? from : find("menu")
    if (back instanceof HTMLElement) back.focus()
  }
  tour.drive()
  return stop
}

const offered = (): string[] => {
  try { return JSON.parse(localStorage.getItem(OFFERED) ?? "[]") } catch { return [] }
}
/** True when this page's tour was offered once, or when tours are turned off. */
export const tourOffered = (page: string) => {
  try { return localStorage.getItem(SEEN) !== null || offered().includes(page) } catch { return true }
}
export const markOffered = (page: string) => {
  try { localStorage.setItem(OFFERED, JSON.stringify([...new Set([...offered(), page])])) } catch {}
}
export const stopOffers = () => {
  try { localStorage.setItem(SEEN, "1") } catch {}
}
