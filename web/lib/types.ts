// Contract between the core logic (lib/) and every screen. Change it only through the orchestrator.

export type Tier = "1" | "2" | "3" | "Emergency" | "Emergency plus admin approval"

export type RequestStatus =
  | "with_tool_admin"
  | "with_security"
  | "with_key_owner" // duplicate found, the owner of the existing key is asked to add the service
  | "with_oncall_admin" // emergency that asks for admin scope
  | "ready"
  | "reused"
  | "declined"
  | "emergency_live"
  | "emergency_ended" // expired or turned off, security review pending
  | "reviewed"

/** One plain-words action a requester can pick. The catalog, not the requester, sets the risk. */
export interface CatalogAction {
  id: string
  tool: string
  label: string // plain words, for example "Read sales opportunities"
  scopes: string[]
  accessLevel: "read" | "write" | "admin"
  sensitivity: string
  orgWide: boolean
  risk?: string // for example "high risk" or "sensitive data"
}

export interface Grant {
  can: { text: string; risk?: string }[]
  cannot?: string
  scopes: string
  target: string
  duration: string
  sentence: string // one-line summary
  title?: string // short noun phrase, at most 45 characters, no full stop
}

export interface HistoryEvent {
  at: string // ISO, mock clock
  actor: string // person name or "Keybot"
  text: string
}

export interface RequestDraft {
  requester: string
  tool: string
  actionIds: string[]
  target: string
  purpose: string
  duration: string
  fallbackOwner: string
  productionDown: boolean
  incidentLink: string
  newKeyReason: string // required when a duplicate exists and the requester still wants a new key
  presetId?: string // R-001 to R-004 when the draft came from the try panel
}

/** What the form shows live, before submit. */
export interface Preview {
  tier: Tier | null // null until tool and actions are chosen
  tierReason: string
  decider: string // name, or "Auto-approve", or "Self-serve, 4 hours"
  backup: string
  thenSecurity: string
  targetTime: string
  duplicates: KeyRecord[]
  ownUnused: KeyRecord[] // keys of the requester on this tool, unused over 90 days
  errors: Partial<Record<keyof RequestDraft, string>>
  relatedKey: string // id of the key the form should show next to the request, "" when none
  durations: { days: number; label: string }[] // the only lengths this tier accepts, default first
}

export interface AccessRequest extends Omit<RequestDraft, "actionIds" | "newKeyReason"> {
  id: string
  team: string
  scopes: string
  tier: Tier
  tierReason: string
  status: RequestStatus
  waitingOn: string // person who must act now, "" when nobody
  toolAdmin: string
  backupToolAdmin: string
  security: string
  duplicateOf: string[]
  relatedKey: string
  newKeyReason: string
  submittedAt: string
  stageSince: string
  targetTime: string
  asked: Grant
  narrower: Grant | null
  toolAdminApproved: "asked" | "narrower" | null
  granted: Grant | null
  declineReason: string
  declineNextStep: string
  issuedKeyId: string
  expiresAt: string
  reviewDueAt: string // iso, when security must review an emergency, "" for other requests
  movedFrom: string // person the request moved on from when they did not answer in time, "" when it did not move
  decidedBy: string[] // people who finished a decision step, so nobody decides two steps
  history: HistoryEvent[]
}

export type KeyStatus = "active" | "paused" | "off" | "expired"
export type ClaimStatus = "not_needed" | "waiting" | "kept" | "turned_off" | "escalated" | "no_answer"

export interface KeyRecord {
  id: string
  tool: string
  name: string
  scopes: string
  target: string
  orgWide: boolean
  accessLevel: string
  sensitivity: string
  environment: string
  purpose: string
  createdBy: string
  creatorStatus: string // "active" or "left"
  owner: string // "" when nobody owns it
  fallbackOwner: string
  createdAt: string
  lastUsedAt: string
  dependsOn: string
  duplicateOf: string
  tier: Tier
  flag: string
  status: KeyStatus
  expiresAt: string // "" when no expiry is set
  claim: ClaimStatus
  claimWith: string // person asked to claim it, "" when not needed
  claimSince: string // day the claim went to the person asked, "" when there is no open claim on a key with no owner. Rule 17: 30 days from here.
  claimDue: string // end of the 7 days after a handover, "" when there is no handover to answer
  handoverFrom: string // person who left and gave up this key, "" when none
  pausedAt: string // when an ownerless key was paused, "" otherwise
  renewal: "" | "reminded" | "with_admin" // "reminded": the owner can renew. "with_admin": a tool admin must answer.
  renewalWith: string // tool admin who must answer, "" when nobody
  renewalBy: string // person who asked for the renewal, "" when it went to the admin by itself (grace)
  renewalRefused: boolean // the tool admin said no, so the key ends on its date
  remindersSent: number[] // days before the end that were already sent: 14 and 1. A key of 14 days or less starts with 14.
  graceUntil: string // end of the 7 days of grace, "" when the key is not in grace
  history: HistoryEvent[]
}

export type MessageKind =
  | "status"
  | "outcome"
  | "decision_card" // tool admin or security must decide
  | "owner_ask"
  | "emergency_granted"
  | "emergency_notice"
  | "review_card"
  | "claim"
  | "renewal" // reminder card for the owner, and the renewal card for the tool admin
  | "info"

/** A chat message. Screens render it live from the request or key it points to. */
export interface Message {
  id: string
  to: string // person name, or a channel such as "#security-review"
  at: string
  kind: MessageKind
  text: string // fallback and notification text
  requestId?: string
  keyIds?: string[]
}

export interface AppState {
  now: string // mock clock, ISO
  viewer: string // person the app is viewed as
  requests: AccessRequest[]
  keys: KeyRecord[]
  messages: Message[]
  left: string[] // people who left in the app. They own nothing and cannot be chosen.
  draft: RequestDraft | null // prefilled form, set by the try panel
}

export type Action =
  | { type: "view_as"; person: string }
  | { type: "set_draft"; draft: RequestDraft | null }
  | { type: "submit"; draft: RequestDraft }
  | { type: "ask_owner_to_reuse"; draft: RequestDraft }
  | { type: "owner_reply"; requestId: string; accept: boolean }
  | { type: "approve"; requestId: string; grant: "asked" | "narrower" }
  | { type: "decline"; requestId: string; reason: string; nextStep: string }
  | { type: "turn_off_key"; keyId: string }
  | { type: "turn_on_key"; keyId: string } // only for a paused key
  | { type: "set_owner"; keyId: string; owner: string }
  | { type: "claim_keep"; keyId: string; purpose: string; expiresInDays: 90 | 30 }
  | { type: "claim_not_mine"; keyId: string }
  | { type: "renew_key"; keyId: string; reason: string } // owner or fallback owner, or the tool admin who confirms
  | { type: "refuse_renewal"; keyId: string; reason: string } // tool admin only
  | { type: "person_left"; person: string }
  | { type: "mark_reviewed"; requestId: string } // refused while the related key has no owner
  | { type: "advance"; to: "target_passed" | "next_working_day" | "next_key_date" | "claim_limit" } // moves the mock clock
  | { type: "reset" }

export interface Preset {
  id: "R-001" | "R-002" | "R-003" | "R-004"
  title: string // for example "Routine read-only key"
  summary: string
  draft: RequestDraft
}
