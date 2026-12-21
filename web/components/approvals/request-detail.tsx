"use client"
import { DecisionBar } from "./decision-bar"
import { EmergencyFacts } from "./emergency"
import { RiskMark, TierBadge, StatusBadge } from "@/components/domain/badges"
import { LedgerList, LedgerRow } from "@/components/domain/ledger"
import { KeyRef, PersonName } from "@/components/domain/people"
import { HistoryList } from "@/components/domain/record"
import { GrantCompare } from "@/components/domain/scope"
import { narrowerReason } from "@/lib/core/rules"
import { ago, useStore, verbPhrase } from "@/lib/store"
import type { AccessRequest } from "@/lib/types"

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h3 className="type-section mb-2">{title}</h3>
      {children}
    </section>
  )
}

export function RequestDetail({ r }: { r: AccessRequest }) {
  const { state } = useStore()
  const what = verbPhrase(r.asked.title ?? r.asked.sentence)
  const dups = r.duplicateOf.map((id) => state.keys.find((k) => k.id === id)).filter((k) => !!k)
  const theirs = state.keys.filter((k) => k.id !== r.issuedKeyId && (k.owner === r.requester || (!k.owner && k.createdBy === r.requester)))
  const rows: [string, React.ReactNode][] = [
    ["Purpose", r.purpose],
    ["Target", r.target],
    ["Duration", r.asked.duration],
    ["Owner", <span key="o"><PersonName name={r.requester} /> <span className="text-muted-foreground">once issued</span></span>],
    ["Fallback", <PersonName key="f" name={r.fallbackOwner} empty="None named" emptyAlert />],
    [
      "Duplicates",
      dups.length ? (
        <div key="d" className="space-y-1">
          {dups.map((k) => (
            <p key={k.id} className="flex flex-wrap items-baseline gap-x-2">
              <KeyRef id={k.id} name={k.name} /> <span className="text-muted-foreground">owner <PersonName name={k.owner} empty="no one" emptyAlert /></span> <RiskMark risk="duplicate" />
            </p>
          ))}
          {r.newKeyReason && <p>Why a new key: {r.newKeyReason}</p>}
        </div>
      ) : (
        <span key="d" className="text-muted-foreground">No key does this already</span>
      ),
    ],
    [
      "Their keys",
      theirs.length ? (
        <ul key="t" className="space-y-1">
          {theirs.slice(0, 4).map((k) => (
            <li key={k.id} className="flex flex-wrap items-baseline gap-x-2">
              <KeyRef id={k.id} name={k.name} /> <span className="text-muted-foreground">{k.tool}, last used <span className="type-id" title={k.lastUsedAt}>{k.lastUsedAt ? ago(state, k.lastUsedAt) : "never"}</span></span>
            </li>
          ))}
          {theirs.length > 4 && <li className="text-muted-foreground">and {theirs.length - 4} more</li>}
        </ul>
      ) : (
        <span key="t" className="text-muted-foreground">No other keys</span>
      ),
    ],
    ...(r.incidentLink ? ([["Incident", <span key="i" className="type-id break-all">{r.incidentLink}</span>]] as [string, React.ReactNode][]) : []),
  ]
  const said: [string, React.ReactNode][] = [
    ...(r.toolAdminApproved
      ? ([["Tool admin", <div key="a"><p><PersonName name={r.toolAdmin} /> approved {r.toolAdminApproved === "narrower" ? "the narrower grant." : "as asked."}</p>{r.toolAdminApproved === "narrower" && <p className="text-muted-foreground">{narrowerReason(r.target)}</p>}</div>]] as [string, React.ReactNode][])
      : []),
    ...(r.status === "declined" ? ([["Declined", <div key="x"><p>{r.declineReason}</p><p className="text-muted-foreground">{r.declineNextStep}</p></div>]] as [string, React.ReactNode][]) : []),
    ...(r.granted && r.status !== "declined" ? ([["Granted", r.granted.sentence]] as [string, React.ReactNode][]) : []),
  ]
  return (
    <article aria-label={`Request ${r.id}`}>
      <p className="type-id flex flex-wrap items-baseline gap-x-3 text-muted-foreground">
        {r.id} <StatusBadge status={r.status} who={r.waitingOn || undefined} />
      </p>
      <h2 className="type-section mt-1">
        <PersonName name={r.requester} /> asks for {what}
      </h2>
      <p className="type-read mt-2 text-muted-foreground">
        On {r.tool}. Why: {r.purpose}
      </p>

      <Section title="Risk">
        <p className="flex flex-wrap items-baseline gap-x-3">
          <TierBadge tier={r.tier} long /> <span>{r.tierReason}</span>
        </p>
      </Section>

      <Section title="What the key could do">
        <GrantCompare asked={r.asked} narrower={r.narrower} />
      </Section>

      <EmergencyFacts r={r} />

      <Section title="Context">
        <LedgerList>
          {rows.map(([label, v]) => (
            <LedgerRow key={label} gutter={label}>
              <div className="break-words">{v}</div>
            </LedgerRow>
          ))}
        </LedgerList>
      </Section>

      {said.length > 0 && (
        <Section title="Decision so far">
          <LedgerList>
            {said.map(([label, v]) => (
              <LedgerRow key={label} gutter={label}>{v}</LedgerRow>
            ))}
          </LedgerList>
        </Section>
      )}

      <Section title="History">
        <HistoryList events={r.history} />
      </Section>

      <DecisionBar r={r} />
    </article>
  )
}
