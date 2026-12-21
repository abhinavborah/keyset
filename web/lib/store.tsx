"use client"
// Stub so screens compile while the core packet is built. The core packet replaces this file and keeps every export.
import type { AccessRequest, Action, AppState, CatalogAction, KeyRecord, Message, Preset, Preview, RequestDraft } from "./types"

export function StoreProvider({ children }: { children: React.ReactNode }) {
  return children
}
export function useStore(): { state: AppState; dispatch: (a: Action) => void } {
  return { state: { now: "2026-12-21T09:00:00", viewer: "Lucas Ferreira", requests: [], keys: [], messages: [], draft: null }, dispatch: () => {} }
}
export const people: { name: string; team: string; role: string; manager: string; status: string }[] = []
export const catalog: CatalogAction[] = []
export const presets: Preset[] = []
export const tools: string[] = []
/** Which hat a person wears, for the switcher and page access. */
export function rolesOf(_person: string): { toolAdminOf: string[]; security: boolean; ownsKeys: boolean } {
  return { toolAdminOf: [], security: false, ownsKeys: false }
}
export function emptyDraft(_requester: string): RequestDraft {
  throw new Error("core packet")
}
export function previewRequest(_state: AppState, _draft: RequestDraft): Preview {
  throw new Error("core packet")
}
/** Requests, emergency reviews and claims waiting on this person. */
export function waitingOn(_state: AppState, _person: string): { requests: AccessRequest[]; reviews: AccessRequest[]; claims: KeyRecord[] } {
  return { requests: [], reviews: [], claims: [] }
}
/** Messages in a direct chat with Keybot (person) or in a channel (starts with #), oldest first. */
export function messagesFor(_state: AppState, _to: string): Message[] {
  return []
}
/** Decline choices that fit this request, each with the next step the requester sees. */
export function declineReasons(_state: AppState, _request: AccessRequest): { reason: string; nextStep: string }[] {
  return []
}
export function scopeText(_scopes: string): { text: string; scope: string; risk?: string }[] {
  return []
}
/** For example "today", "yesterday", "203 days ago", on the mock clock. */
export function ago(_state: AppState, _iso: string): string {
  return ""
}
