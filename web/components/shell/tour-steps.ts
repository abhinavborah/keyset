/** The steps of each page tour. Plain data: no driver.js here, so a test can read it. `at` is a data-tour mark on the page. */
export type TourStep = { at: string; title: string; text: string; side?: "top" | "bottom" | "left" | "right" }

/** A page tour has at most this many steps, so a page with many parts still stays short. */
export const MAX_STEPS = 5

export const tourSteps: Record<string, TourStep[]> = {
  "/home": [
    { at: "sample", title: "Start with a sample", text: "Each card fills in a request for you. You check it before it goes." },
    { at: "menu", title: "Everything else is here", text: "Chat, Approvals, Keys and Claims are in this menu." },
    { at: "chat", title: "Ask in Chat", text: "Say what you need. Keybot sends the request to the right person." },
    { at: "approvals", title: "Decide in Approvals", text: "See what the key could do, then approve or decline." },
    { at: "keys", title: "Find any key", text: "Each key shows its owner, its last use and its end date." },
    { at: "account", title: "Change who you are", text: "Ask as one person, then switch here and approve as the next one." },
    { at: "demo", title: "Skip time, or start again", text: "Jump to the next key reminder, or let Yuki Tanaka leave. The clock and the data are made up. You can open this tour again here." },
  ],
  "/chat": [
    { at: "chat-rooms", title: "Your chats", text: "Keybot is where a request starts. Its answers and reminders about your keys come here too." },
    { at: "chat-start", title: "Start with a sample", text: "A sample fills in a request for you to check. You can also type / below." },
    { at: "chat-log", title: "Every update is here", text: "Each step of a request is posted in this chat, so nobody has to ask for the status." },
    { at: "chat-new", title: "Request a key", text: "The form asks for the purpose, an owner and a fallback owner. Before you send, it shows the risk level, who decides and the time limit.", side: "bottom" },
    { at: "chat-composer", title: "Type or use a command", text: "Type a slash to see the commands. /newkey starts a request." },
  ],
  "/approvals": [
    { at: "appr-tabs", title: "Three lists", text: "For you waits on your decision. Waiting waits on someone else, and Decided is the record." },
    { at: "appr-rows", title: "Pick a request", text: "Each row shows the key, its risk level and who it waits on." },
    { at: "appr-empty", title: "Nothing here yet", text: "A request made in Chat or on Home shows up here for the person who decides. Nobody decides their own request." },
    { at: "appr-try", title: "Start a sample", text: "This sample sends a request as Lucas. Send it, then view as Daniel Okafor to decide." },
    { at: "appr-steps", title: "Who decides, and by when", text: "Each step names the decider. If nobody answers by the time limit, the request goes to the next person." },
    { at: "appr-grant", title: "What the key could do", text: "Check the reach before you decide. A narrower grant may be on offer." },
    { at: "appr-decision", title: "Decide here", text: "Approve or decline. A decline gives a reason and the next step.", side: "top" },
  ],
  "/keys": [
    { at: "keys-head", title: "The gap in numbers", text: "This counts live keys with no owner or no purpose. Nobody can review or turn off such a key with confidence.", side: "bottom" },
    { at: "keys-filters", title: "Search and filter", text: "Find a key by name, person, tool or risk level.", side: "bottom" },
    { at: "keys-tabs", title: "Quick views", text: "Show only keys with no owner, no purpose, a creator who left, or no use for a long time.", side: "bottom" },
    { at: "keys-list", title: "Open any key", text: "Each key shows its owner, its last use and its end date. Open one to see its record.", side: "top" },
  ],
  "/keys/record": [
    { at: "rec-head", title: "Purpose and end date", text: "Every new key has a purpose and an end date. The risk level says how much harm it could do.", side: "bottom" },
    { at: "rec-warning", title: "What needs fixing", text: "A key nobody claims in 30 days is paused for 14 days, then turned off. A key in use is never paused; it goes to the tool admin.", side: "bottom" },
    { at: "rec-renew", title: "The end of the key", text: "The owner and the fallback owner get a reminder before the end date. The owner renews with one click.", side: "bottom" },
    { at: "rec-can", title: "What it can reach", text: "The actions the key allows, and why it has this risk level.", side: "top" },
    { at: "rec-details", title: "Owner and fallback", text: "Who owns the key, who takes over, who approved it, and when it ends.", side: "left" },
    { at: "rec-history", title: "History", text: "Each approval, renewal and change is on record, with who did it.", side: "top" },
  ],
  "/claims": [
    { at: "claims-progress", title: "Old keys, one answer each", text: "A key that nobody claims in 30 days is paused for 14 days, then turned off.", side: "bottom" },
    { at: "claims-clock", title: "See the 30-day limit", text: "Open the clock menu and choose Go to the claim limit. A key nobody claimed is paused for 14 days.", side: "bottom" },
    { at: "claims-card", title: "Is this key yours?", text: "The card shows its last use, who made it and what stops if it is turned off.", side: "top" },
    { at: "claims-answer", title: "Give an answer", text: "Keep it and you become its owner. Turn it off, or say it is not yours and it goes to the tool admin.", side: "top" },
    { at: "claims-others", title: "Waiting on others", text: "Keys that wait on someone else. The eye shows the page as that person.", side: "top" },
  ],
}

/** The short offer shown the first time a page opens: the page name and what it is for. */
export const tourIntro: Record<string, { name: string; text: string }> = {
  "/home": { name: "Home", text: "Start here. Try a sample request, and see what waits on you." },
  "/chat": { name: "Chat", text: "Ask Keybot for a key in plain words. It works out the risk and who decides." },
  "/approvals": { name: "Approvals", text: "Requests that wait on your decision, on someone else, or are decided." },
  "/keys": { name: "Keys", text: "Every key in the company, with its owner, purpose and end date." },
  "/keys/record": { name: "the key record", text: "One key: what it can do, who approved it, and its history." },
  "/claims": { name: "Claims", text: "Old keys that need an owner or a purpose before they are paused." },
}
