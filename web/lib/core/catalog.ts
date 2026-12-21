import type { CatalogAction } from "../types.ts"

type Level = CatalogAction["accessLevel"]
// One action per scope, so a label never hides a second scope. The catalog, not the requester, sets the risk.
const a = (tool: string, id: string, label: string, scope: string, accessLevel: Level, sensitivity: string, orgWide = false, risk?: string): CatalogAction => ({
  id: `${tool.toLowerCase().replace(/\s+/g, "-")}-${id}`,
  tool,
  label,
  scopes: [scope],
  accessLevel,
  sensitivity,
  orgWide,
  risk: risk ?? (accessLevel === "admin" || orgWide ? "high risk" : ["customer", "payment", "employee", "source_code"].includes(sensitivity) ? "sensitive data" : undefined),
})

export const catalog: CatalogAction[] = [
  a("Slack", "post", "Post messages as a bot", "chat:write", "write", "internal"),
  a("Slack", "channels", "See the list of channels", "channels:read", "read", "internal"),
  a("Slack", "users", "Read user profiles", "users:read", "read", "employee"),
  a("Slack", "emails", "Read every user's email address", "users:read.email", "read", "employee", true),
  a("Salesforce", "opportunities", "Read sales opportunities (stage, amount, close date)", "read opportunities", "read", "internal"),
  a("Salesforce", "forecasts", "Read sales forecasts", "read forecasts", "read", "internal"),
  a("Salesforce", "quotas", "Read sales quotas", "read quotas", "read", "internal"),
  a("Salesforce", "accounts", "Read customer accounts", "read accounts", "read", "customer"),
  a("Salesforce", "contacts", "Read customer contacts", "read contacts", "read", "customer"),
  a("Salesforce", "create-leads", "Create leads", "create leads", "write", "customer"),
  a("Salesforce", "edit-leads", "Change leads", "edit leads", "write", "customer"),
  a("Salesforce", "edit-accounts", "Change customer accounts", "edit accounts", "write", "customer"),
  a("GitHub", "org-admin", "Do anything in the whole GitHub org: manage members, settings and every repo", "admin:org", "admin", "source_code", true),
  a("GitHub", "repo", "Read and change code in every repo", "repo", "write", "source_code", true),
  a("GitHub", "delete-repo", "Delete repositories", "delete_repo", "admin", "source_code", true),
  a("GitHub", "contents-read", "Read code in a repo", "contents:read", "read", "source_code"),
  a("GitHub", "contents-write", "Change code in a repo", "contents:write", "write", "source_code"),
  a("GitHub", "actions-write", "Run and change build workflows", "actions:write", "write", "source_code"),
  a("GitHub", "pulls-write", "Open and merge pull requests", "pull_requests:write", "write", "source_code"),
  a("Jira", "read", "Read Jira issues and boards", "read:jira-work", "read", "internal"),
  a("Jira", "write", "Create and change Jira issues", "write:jira-work", "write", "internal"),
  a("Zendesk", "tickets-read", "Read support tickets", "tickets:read", "read", "customer"),
  a("Zendesk", "users-read", "Read user profiles", "users:read", "read", "customer"),
  a("Zendesk", "tickets-write", "Change support tickets", "tickets:write", "write", "customer"),
  a("Zendesk", "macros-write", "Change support macros", "macros:write", "write", "internal"),
  a("Zendesk", "help-center", "Publish Help Center articles", "help_center:write", "write", "public"),
  a("Datadog", "dashboards", "Read dashboards", "dashboards_read", "read", "internal"),
  a("Datadog", "metrics-read", "Read metrics", "metrics_read", "read", "internal"),
  a("Datadog", "metrics-write", "Send metrics", "metrics_write", "write", "internal"),
  a("Datadog", "traces-write", "Send traces", "traces_write", "write", "internal"),
  a("Datadog", "synthetics-read", "Read synthetic tests", "synthetics_read", "read", "internal"),
  a("Datadog", "synthetics-write", "Create and change synthetic tests", "synthetics_write", "write", "internal"),
  a("PagerDuty", "incidents-write", "Open and update incidents", "incidents:write", "write", "internal"),
  a("PagerDuty", "services-read", "Read services", "services:read", "read", "internal"),
  a("PagerDuty", "schedules-read", "Read on-call schedules", "schedules:read", "read", "internal"),
  a("Snowflake", "finance-write", "Write to the FINANCE.REVENUE table", "write to FINANCE.REVENUE", "write", "customer"),
  a("Snowflake", "load-wh", "Use the LOAD_WH warehouse", "usage on LOAD_WH", "read", "internal"),
  a("Snowflake", "analytics-read", "Read the ANALYTICS schema", "select on ANALYTICS schema", "read", "internal"),
  a("Snowflake", "customer-read", "Read the CUSTOMER schema", "select on CUSTOMER schema", "read", "customer"),
  a("Snowflake", "export", "Copy data out to a stage", "copy into stage", "write", "customer"),
  a("Stripe", "webhooks", "Create and change the endpoints that receive payment events", "webhook_endpoints:write", "write", "payment", false, "high risk"),
  a("Stripe", "charges", "Read payment charges", "charges:read", "read", "payment"),
  a("Stripe", "customers", "Read customer records", "customers:read", "read", "customer"),
  a("Stripe", "balance", "Read the account balance", "balance:read", "read", "payment"),
  a("Stripe", "payouts", "Read payouts", "payouts:read", "read", "payment"),
  a("Stripe", "test-mode", "Do anything in the test-mode account", "test mode: all resources write", "write", "internal"),
  a("Google Workspace", "users-admin", "Manage every user account", "admin.directory.user", "admin", "employee", true),
  a("Google Workspace", "groups-admin", "Manage every group", "admin.directory.group", "admin", "employee", true),
  a("Google Workspace", "drive", "Read every file in Drive", "drive.readonly", "read", "internal", true),
  a("Google Workspace", "audit", "Read audit reports", "admin.reports.audit.readonly", "read", "internal", true),
  a("Google Workspace", "calendar", "Create and change calendar events", "calendar.events", "write", "internal"),
]

export const actionById = (id: string) => catalog.find((c) => c.id === id)

/** Scope tokens of a text such as "chat:write; channels:read". Text in brackets is a note, not a scope. */
export const splitScopes = (s: string): string[] =>
  s.replace(/\(.*?\)/g, "").split(";").map((t) => t.trim()).filter(Boolean)

const LEVELS: CatalogAction["accessLevel"][] = ["read", "write", "admin"]
export interface Traits {
  accessLevel: CatalogAction["accessLevel"]
  sensitivity: string
  orgWide: boolean
}
/** The widest access, the most sensitive data and org-wide reach over a set of actions. */
export function traitsOf(actions: CatalogAction[]): Traits {
  const order = ["public", "internal", "employee", "customer", "payment", "source_code"]
  return {
    accessLevel: actions.reduce<CatalogAction["accessLevel"]>((m, c) => (LEVELS.indexOf(c.accessLevel) > LEVELS.indexOf(m) ? c.accessLevel : m), "read"),
    sensitivity: actions.reduce((m, c) => (order.indexOf(c.sensitivity) > order.indexOf(m) ? c.sensitivity : m), "public"),
    orgWide: actions.some((c) => c.orgWide),
  }
}

/** Catalog actions that match scope text on one tool. The first action per scope wins. */
export function actionsForScopes(tool: string, scopes: string): CatalogAction[] {
  return splitScopes(scopes).flatMap((t) => catalog.find((c) => c.tool === tool && c.scopes.includes(t)) ?? [])
}

/** A label as a verb phrase for use after "asks to" or "allows ... to", for example "read sales forecasts". */
export const verbPhrase = (label: string): string => label.charAt(0).toLowerCase() + label.slice(1)

const DOCS_TARGET = /^docs-site( repo)?$/i

/** Plain words for each scope in the text. An unknown scope shows as itself. The optional target lets the public docs repo read as public. */
export function scopeText(scopes: string, target?: string): { text: string; scope: string; risk?: string }[] {
  return splitScopes(scopes).map((t) => {
    if (t === "contents:read" && target && DOCS_TARGET.test(target.trim())) return { text: "Read a public docs repo", scope: t }
    const c = catalog.find((x) => x.scopes.includes(t))
    return c ? { text: c.label, scope: t, ...(c.risk ? { risk: c.risk } : {}) } : { text: t, scope: t }
  })
}
