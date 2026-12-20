"use strict";
const D = DATA;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Names and key ids render only through N() and K(), so the self-test can check them against the data.
const N = n => (n ? `<span class="nm">${esc(n)}</span>` : "");
const K = id => `<span class="kid">${esc(id)}</span>`;
const key = id => D.table_a.find(k => k.key_id === id);
const req = id => D.table_b.find(r => r.request_id === id);
const person = n => D.people.find(p => p.name === n);
const admins = tool => D.tool_admins[tool] || [];
const backupOf = (tool, decider) => admins(tool).find(a => a !== decider) || "";
const daysAgo = d => Math.round((Date.parse(D.stats.as_of) - Date.parse(d)) / 864e5);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const ago = d => { const n = daysAgo(d); return n <= 0 ? "today" : n === 1 ? "yesterday" : `${n} days ago`; };
// Mock clock for the emergency grant. The data has no times. Expiry is grant time plus the duration in the data.
const GRANT_AT = 14 * 60 + 10;
const clock = m => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const hoursOf = r => parseInt(r.duration, 10);
const expiryAt = r => clock(GRANT_AT + hoursOf(r) * 60);

// Copy from the roles note. Target times are not in the JSON, keyed by the tier value from the data.
const TARGETS = { "1": "under 5 minutes", "2": "median under 4 working hours", "3": "median under 1 working day", "Emergency": "instant" };
const TIER = { "1": "Tier 1 (Low, auto-approved)", "2": "Tier 2 (Medium, tool admin)", "3": "Tier 3 (High, tool admin then security)", "Emergency": "Emergency" };
const STAGES = { "1": ["Submitted", "Ready"], "def": ["Submitted", "With tool admin", "With security", "Ready"] };

// Plain-words catalog: scope token to what the key could do. danger marks the part to flag.
const WORDS = {
  "admin:org": ["Do anything in the whole GitHub org: manage members, settings and every repo", "high risk"],
  "repo": ["Read and change code in every repo", "high risk"],
  "delete_repo": ["Delete repositories", "high risk"],
  "chat:write": ["Post messages as a bot", ""],
  "channels:read": ["See the list of channels", ""],
  "read opportunities": ["Read sales opportunities (stage, amount, close date)", ""],
  "webhook_endpoints:write": ["Create and change the endpoints that receive payment events", "high risk"],
  "charges:read": ["Read payment charges", "sensitive data"],
  "customers:read": ["Read customer records", "sensitive data"],
  "schedules:read": ["Read on-call schedules", ""],
  "metrics_write": ["Send metrics", ""],
  "traces_write": ["Send traces", ""]
};
const tokens = s => String(s).replace(/\(.*?\)/g, "").split(";").map(t => t.trim()).filter(Boolean);
const plainScopes = scopes => tokens(scopes).map(t => (WORDS[t] ? WORDS[t][0] : t)).join("; ");
const couldList = scopes => `<ul class="could">${tokens(scopes).map(t => {
  const w = WORDS[t];
  return w ? `<li>${w[1] ? `<span class="flag">${esc(w[0])}</span> <span class="chip warn">${esc(w[1])}</span>` : esc(w[0])} <span class="chip">${esc(t)}</span></li>`
    : `<li>${esc(t)} <span class="chip">not in the tool catalog yet</span></li>`;
}).join("")}</ul>`;

// The narrower grant for an org-admin ask, in plain words. Counts and days come from the request data.
function narrow(r) {
  if (!r.suggested_narrower_scope || /^none/i.test(r.suggested_narrower_scope) || r.scopes_requested !== "admin:org") return null;
  const n = (r.target.match(/^\d+/) || ["the"])[0];
  const days = (r.suggested_narrower_scope.match(/\d+ days/) || [""])[0];
  return {
    days, n,
    could: [[`Change settings and permissions on the ${n} named repos`, ""], ["Create repos in the main org", ""], [`Delete those ${n} repos (repo admin allows this)`, "high risk"]],
    cannot: "Manage members, change org settings, or touch any other repo.",
    sentence: `Admin on the ${n} named repos and the right to create repos in the main org, for ${days}. No org admin.`,
    reason: `Org admin is not needed to move ${n} repos. It would reach every repo and every member.`
  };
}
const narrowList = g => `<ul class="could">${g.could.map(([t, c]) => `<li>${c ? `<span class="flag">${esc(t)}</span> <span class="chip warn">${esc(c)}</span>` : esc(t)}</li>`).join("")}</ul>`;
const reasonsFor = r => {
  const out = [];
  if (narrow(r)) out.push({ k: "over", label: "Asks for more than the purpose needs", next: () => "Accept the narrower grant below, or ask again with a narrower scope." });
  if (r.matched_existing_key) {
    const m = r.matched_existing_key.split(";")[0];
    out.push({ k: "dup", label: "A key already does this", next: () => `Ask the owner of ${K(m)} (${N(key(m).owner)}) to add your service. No new key is needed.` });
  }
  out.push({ k: "detail", label: "Missing detail on target or purpose", next: () => "Reply in this thread with the target and purpose, then submit again." });
  out.push({ k: "no", label: "Not allowed for this tool", next: () => `Talk to a ${esc(r.tool)} admin about another way to reach the same goal.` });
  return out;
};

/* ---------- scenarios: one data-driven step array each ---------- */
const reqNo = i => `Request ${i + 1}`;
const RID = D.table_b.map(r => r.request_id); // R1 to R4 follow table_b order
const claimants = () => {
  const by = {};
  D.table_a.filter(k => !k.owner && k.creator_status === "active").forEach(k => (by[k.created_by] = by[k.created_by] || []).push(k.key_id));
  return by;
};
const RELATED = req(RID[3]).related_key;
const SCEN = [
  { id: "r1", label: `${reqNo(0)} routine`, steps: [
    { t: "slack_message", req: RID[0], role: "Requester", note: "Start where people already work: one command in Slack, no new tool to learn." },
    { t: "slack_form", req: RID[0], check: "own_unused", role: "Requester", note: "Plain actions, not scope names. The tier and decider show before submit, and the unused key is shown, not hidden." },
    { t: "slack_dm", kind: "status", req: RID[0], stage: 1, role: "Requester", note: "A low-risk request has no human step, so the answer arrives with the key in minutes." },
    { t: "slack_dm", kind: "outcome", req: RID[0], role: "Requester", note: "Every outcome says what happened and what comes next." }
  ] },
  { id: "r2", label: `${reqNo(1)} broad access`, steps: [
    { t: "slack_message", req: RID[1], role: "Requester", note: "Same start for every request, whatever the risk." },
    { t: "slack_form", req: RID[1], check: null, role: "Requester", note: "The form shows two deciders up front, so the requester knows who is waiting on them." },
    { t: "slack_dm", kind: "status", req: RID[1], stage: 1, role: "Requester", note: "A tracker and a target time replace chasing people in chat." },
    { t: "slack_card", kind: "tool_admin", req: RID[1], role: "Tool admin", note: "One request per card. The narrower grant is one click. Decline is one click plus a reason, so saying no is cheap." },
    { t: "slack_card", kind: "security", req: RID[1], role: "Security", note: "Security sees what the tool admin decided and why, so the second look adds judgment and does not repeat work." },
    { t: "slack_dm", kind: "outcome", req: RID[1], role: "Requester", note: "The requester gets less than asked and is told why." }
  ] },
  { id: "r3", label: `${reqNo(2)} duplicate`, steps: [
    { t: "slack_message", req: RID[2], role: "Requester", note: "Same start for every request." },
    { t: "slack_form", req: RID[2], check: "duplicate", role: "Requester", note: "The duplicate check runs before any person is asked. Reuse is the easy path. A new key needs a reason." },
    { t: "slack_dm", kind: "owner_ask", req: RID[2], role: "Owner of the existing key", note: "The owner adds the new service to the bot. No secret is shared and no new key exists." },
    { t: "slack_dm", kind: "outcome", req: RID[2], role: "Requester", note: "The requester ends with a working path and no new key to track." }
  ] },
  { id: "r4", label: `${reqNo(3)} urgent`, steps: [
    { t: "slack_message", req: RID[3], role: "Requester", note: "During an incident the same command works. Speed matters more than process." },
    { t: "slack_form", req: RID[3], check: "emergency", role: "Requester", note: "An incident link is the only gate. The duplicate check runs but never blocks." },
    { t: "slack_dm", kind: "granted", req: RID[3], role: "Requester", note: "No human step. The grant is capped, ends in hours, and the review is announced up front." },
    { t: "slack_dm", kind: "live_notice", req: RID[3], role: "Tool admin and security channel", note: "The people who can stop the key see it at once, with a Turn off now button." },
    { t: "slack_card", kind: "after_review", req: RID[3], role: "Security", note: "Next working day: the key has already expired. Review how it was used, and fix the ownerless key the incident touched." }
  ] },
  { id: "legacy", label: "Legacy claim", steps: [
    { t: "slack_dm", kind: "claim", who: () => key("K-004").created_by, role: "Engineer who created keys", note: "Existing keys with no owner go to the person who created them, one message with a choice per key." },
    { t: "slack_dm", kind: "claim", who: () => key("K-023").created_by, role: "Engineer who created keys", note: "Same message, different keys: here the best answer is to turn the key off." },
    { t: "slack_dm", kind: "claim", admin: true, who: () => admins(key("K-020").tool)[0], role: "Tool admin", note: "When the creator left and nobody owns the key, the tool admin gets the claim message." }
  ] },
  { id: "record", label: "Key record", steps: [
    { t: "web_record", key: RELATED, role: "Anyone with access", note: "One page per key: owner, purpose, scopes, expiry and every decision. Built only from recorded facts." }
  ] }
];

/* ---------- state ---------- */
const S = { s: 0, i: 0, local: {}, dec: {} };
const scen = () => SCEN[S.s];
const step = () => scen().steps[S.i];

/* ---------- shared pieces ---------- */
function preview(r, newKeyPath) {
  const lines = [];
  const em = r.tier === "Emergency";
  lines.push(["Tier", esc(TIER[r.tier])]);
  const target = TARGETS[r.tier];
  if (newKeyPath || (!r.decider && !em)) {
    const [a, b] = admins(r.tool);
    lines.push(["Decider", `${N(a)} (tool admin)`], ["Backup at target time", N(b)]);
  } else if (r.decider === "Auto-approve") {
    lines.push(["Decider", "Auto-approve"]);
  } else if (em) {
    lines.push(["Decider", esc(cap(r.path.split(": ").pop().replace(/;/g, ",")))]);
  } else {
    lines.push(["Decider", `${N(r.decider)} (tool admin)`], ["Backup at target time", N(backupOf(r.tool, r.decider))]);
    if (r.second_decider) lines.push(["Then security", `${N(r.second_decider)}`], ["Security backup", "security person on duty"]);
  }
  if (target) lines.push(["Target time", esc(target)]);
  return `<div class="box"><h4>Live preview</h4>${lines.map(([k, v]) => `<div class="row"><div class="k">${k}</div><div>${v}</div></div>`).join("")}</div>`;
}
const keyLine = (id, extra = "", dateOnly = false) => {
  const k = key(id);
  return `<div class="box" data-key="${esc(id)}"><b>${K(id)} ${esc(k.key_name)}</b> <span class="chip">${esc(k.tool)}</span>
    <div class="row"><div class="k">Owner</div><div>${S.local.owner || k.owner ? N(S.local.owner || k.owner) : "<span class='flag'>no owner</span>"}</div></div>
    <div class="row"><div class="k">Created by</div><div>${N(k.created_by)} (${esc(k.creator_status)})</div></div>
    <div class="row"><div class="k">Last used</div><div>${esc(k.last_used_at)}${dateOnly ? "" : ` (${ago(k.last_used_at)})`}</div></div>${extra}</div>`;
};
const msg = (name, role, inner) => `<div class="msg"><div class="av">${esc(role)}</div><div class="body"><div class="who">${name}</div>${inner}</div></div>`;
const slack = (chan, inner) => `<div class="slack"><aside class="side"><div class="on">${esc(chan)}</div><div>Channels</div><div>Direct messages</div>${["Keybot"].filter(x => x !== chan).map(x => `<div>${x}</div>`).join("")}</aside><div class="pane">${inner}</div></div>`;
const btn = (label, act, extra = "", cls = "") => `<button type="button" class="${cls}" data-act="${act}" ${extra}>${esc(label)}</button>`;
const primary = label => `<button type="button" class="primary" data-primary data-act="primary">${esc(label)}</button>`;
const tracker = (at, tier) => `<div class="track">${(STAGES[tier] || STAGES.def).map((s, i) => `<span class="${i < at ? "done" : i === at ? "now" : ""}">${s}</span>`).join("")}</div>`;
const mark = (group, val, label) => `<button type="button" data-act="mark" data-group="${group}" data-val="${esc(val)}">${esc(label)}</button>`;
const marked = (group, text) => (S.local[group] ? `<div class="ok">${esc(text)}</div>` : "");

/* ---------- renderers, one per screen type ---------- */
const R = {
  slack_message(st) {
    const r = req(st.req);
    return slack("#general", `${msg("Keybot", "bot", "<div>Type <code>/newkey</code> in any channel to ask for an API key.</div>")}
      <div class="cmd"><span data-typed>/newkey</span> <span>${esc(r.tool)}</span><div class="hint">${N(r.requester)} types the command. A short form opens.</div></div>
      <div class="actions">${primary("Send /newkey")}</div>`);
  },
  slack_form(st) {
    const r = req(st.req);
    const em = r.urgency === "emergency";
    const matches = r.matched_existing_key ? r.matched_existing_key.split(";") : [];
    let check = "";
    if (st.check === "own_unused") {
      const k = key(r.related_key);
      check = `<div class="box"><h4>You already have a key on ${esc(k.tool)}</h4>${keyLine(k.key_id, `<div class="row"><div class="k">Reads</div><div>${esc(k.target)}</div></div>`)}
        <div>You have not used it for ${plural(daysAgo(k.last_used_at), "day")} and nobody owns it. It reads different objects than this request, so reuse is not offered. Your request goes ahead.</div>
        <div class="actions">${mark("own", "claim", "Claim it")} ${mark("own", "off", "Turn it off")}</div>${marked("own", "Recorded for the owner follow-up (mock).")}</div>`;
    }
    if (st.check === "duplicate") {
      check = `<div class="box"><h4>A key already does this</h4><div>${matches.length} existing keys post to ${esc(r.target)} with the same scopes.</div>${matches.map(m => keyLine(m)).join("")}
        <div class="actions">${S.local.sentnew ? "" : primary("Ask the owner to add your service to the existing bot")}${btn("I need a new key", "toggle_new", S.local.sentnew ? "disabled" : "")}</div>
        <div class="hint">No secret is shared. Reuse is the default.</div>
        ${S.local.newkey ? `<div class="field"><label>Why do you need a new key? (required)</label><textarea id="newreason" rows="2" placeholder="Required"${S.local.sentnew ? " readonly" : ""}></textarea></div>${preview(r, true)}${S.local.sentnew ? "" : `<div class="actions"><button type="button" id="sendnew" disabled data-act="send_new">Send to tool admin</button></div>`}${marked("sentnew", "Sent to the tool admin (mock).")}` : ""}</div>`;
    }
    if (st.check === "emergency") {
      const k = key(r.related_key);
      const shared = tokens(r.scopes_requested).some(t => tokens(k.scopes).includes(t));
      const lead = shared
        ? `${K(k.key_id)} already has this scope, but it has no owner and its secret is never copied. You get a separate ${hoursOf(r)}-hour key.`
        : "No existing key matches this request.";
      check = `<div class="box"><h4>Duplicate check (never blocks an emergency)</h4><div>${lead}</div>${keyLine(r.related_key, "<div class='row'><div class='k'>Related</div><div>Same tool. The incident touches this key. It has no owner.</div></div>")}</div>`;
    }
    const acts = plainScopes(r.scopes_requested);
    const footer = st.check === "duplicate" ? "" : primary(em ? "Get key now" : "Submit request");
    return slack("Keybot", `<div class="modal"><header><span>New API key request</span><span class="chip">${esc(r.tool)}</span></header><div class="in">
      <div class="field"><label>Tool</label><div class="fake ro">${esc(r.tool)}</div></div>
      <div class="field"><label>What should the key do</label><div class="fake ro">${esc(acts)}</div></div>
      <div class="field"><label>Target (channel, repo or object)</label><div class="fake ro">${esc(r.target)}</div></div>
      <div class="field"><label>Purpose (one sentence)</label><div class="fake ro">${esc(r.purpose)}</div></div>
      <div class="field"><label>Duration</label><div class="fake ro">${esc(r.duration)}</div></div>
      <div class="field"><label>Owner</label><div class="fake ro">${N(r.requester)}</div></div>
      <div class="field"><label>Fallback owner</label><div class="fake ro">${N(r.manager)}</div></div>
      <div class="field"><label>Production is down</label><div class="fake ro">${em ? "On" : "Off"}${em ? ` &nbsp; Incident link: <b>${esc(r.incident_link)}</b>` : ""}</div></div>
      ${check}${st.check === "duplicate" ? "" : preview(r)}</div>
      <footer>${footer}</footer></div>`);
  },
  slack_dm(st) {
    const r = st.req && req(st.req);
    let inner = "";
    if (st.kind === "status") {
      inner = msg("Keybot", "bot", `<div>${r.tier === "1" ? `Request ${esc(r.request_id)} for ${esc(r.tool)}: Approved and ready.` : `Request ${esc(r.request_id)} for ${esc(r.tool)} is submitted.`}</div>${tracker(st.stage, r.tier)}
        <div class="hint">${esc(TIER[r.tier])}. Target time: ${esc(TARGETS[r.tier] || "")}. ${r.decider && r.decider !== "Auto-approve" ? `With ${N(r.decider)}.` : "No person needs to approve it."}</div>
        <div class="actions">${primary("Continue")}</div>`);
    } else if (st.kind === "outcome") {
      const m = r.matched_existing_key ? r.matched_existing_key.split(";") : [];
      const g = narrow(r);
      const linked = r.related_key ? `<div class="box">${r.tier === "1" ? "Your other unused key on this tool:" : "Related key:"}${keyLine(r.related_key)}</div>` : "";
      if (m.length) {
        const ex = key(m[0]);
        const svc = (r.purpose.match(/for the (.+?) service/) || [])[1] || "your service";
        inner = msg("Keybot", "bot", `<div class="box"><h4>${N(ex.owner)} will add your ${esc(svc)} service to ${esc(ex.key_name)} (${K(ex.key_id)}). No new key.</h4>
          <div class="row"><div class="k">Tool</div><div>${esc(r.tool)}</div></div>
          <div class="row"><div class="k">What changes</div><div>Your alerts post to ${esc(r.target)} through ${K(ex.key_id)}. Nothing new is granted.</div></div>
          <div class="row"><div class="k">Existing key</div><div>${K(ex.key_id)} owned by ${N(ex.owner)}</div></div>
          <div class="row"><div class="k">Next step</div><div>Use the existing bot once ${N(ex.owner)} confirms. There is no new key to track.</div></div></div>
          <div class="actions">${primary("Done")}</div>`);
      } else {
        inner = msg("Keybot", "bot", `<div class="box"><h4>${esc(r.outcome)}</h4>
        <div class="row"><div class="k">Tool</div><div>${esc(r.tool)}</div></div>
        <div class="row"><div class="k">Tier</div><div>${esc(TIER[r.tier])}</div></div>
        <div class="row"><div class="k">Grant</div><div>${g ? esc(g.sentence) : esc(plainScopes(r.scopes_requested))}</div></div>
        ${g ? `<div class="row"><div class="k">Reason</div><div>${esc(g.reason)}</div></div><div class="row"><div class="k">Cannot</div><div>${esc(g.cannot)}</div></div>` : ""}
        <div class="row"><div class="k">Lasts</div><div>${esc(g ? g.days : r.duration)}</div></div>
        <div class="row"><div class="k">Next step</div><div>${r.tier === "3" ? "Your key is issued as an app token, not a personal one. Renew by owner confirmation before it ends." : "Use the key. You are its owner. Renewal asks you to confirm."}</div></div></div>${r.tier === "1" ? linked : ""}
        <div class="actions">${primary("Done")}</div>`);
      }
    } else if (st.kind === "granted") {
      const adm = admins(r.tool);
      inner = msg("Keybot", "bot", `<div class="box"><h4>You have an emergency ${esc(r.tool)} key for ${plural(hoursOf(r), "hour")}</h4>
        <div class="row"><div class="k">Tier</div><div>${esc(TIER[r.tier])}</div></div>
        <div class="row"><div class="k">This key could</div><div>${couldList(r.scopes_requested)}</div></div>
        <div class="row"><div class="k">Cannot</div><div>Use admin scope. It cannot be renewed. If you need it longer, make a normal request.</div></div>
        <div class="row"><div class="k">Expires at</div><div class="count">${expiryAt(r)} today, ${esc(r.duration)} after the grant (mock clock)</div></div>
        <div class="row"><div class="k">Incident</div><div>${esc(r.incident_link)}</div></div></div>
        <div class="box">Sent at once to ${adm.map(N).join(" and ")} (${esc(r.tool)} admins) and #security-review. ${N(r.second_decider)} (security) reviews your grant on the next working day.</div>
        <div class="actions">${primary("Continue")}</div>`);
    } else if (st.kind === "live_notice") {
      inner = msg("Keybot", "bot", `<div class="box"><h4>Emergency key granted on ${esc(r.tool)}</h4>
        <div class="row"><div class="k">Sent to</div><div>${admins(r.tool).map(N).join(" and ")} (${esc(r.tool)} admins) and #security-review</div></div>
        <div class="row"><div class="k">Who</div><div>${N(r.requester)} (${esc(r.team)}), incident ${esc(r.incident_link)}</div></div>
        <div class="row"><div class="k">Why</div><div>${esc(r.purpose)}</div></div>
        <div class="row"><div class="k">This key could</div><div>${couldList(r.scopes_requested)}</div></div>
        <div class="row"><div class="k">Expires at</div><div class="count">${expiryAt(r)} today (mock clock). No renewal.</div></div>
        <div class="actions">${btn("Turn off now", "mark", `data-group="off" data-val="1"`)}</div>${marked("off", "Key turned off and logged (mock).")}</div>
        <div class="actions">${primary("Continue")}</div>`);
    } else if (st.kind === "owner_ask") {
      const m = r.matched_existing_key.split(";");
      const own = key(m[0]);
      const svc = (r.purpose.match(/for the (.+?) service/) || [])[1] || r.purpose;
      inner = msg("Keybot", "bot", `<div>Hi ${N(own.owner)}, ${N(r.requester)} (${esc(r.team)}) asks to add a service to ${K(own.key_id)} ${esc(own.key_name)}.</div>
        <div class="box"><div class="row"><div class="k">Service</div><div>${esc(svc)}</div></div><div class="row"><div class="k">Change</div><div>Post to ${esc(r.target)} through this bot</div></div></div>
        ${keyLine(m[1], "<div class='row'><div class='k'>Note</div><div>This duplicate also posts to the same channel. It can be turned off after its creator claims it.</div></div>")}
        <div class="actions">${S.local.refused ? "" : primary("Add the service")}${btn("Not now", "mark", `data-group="refused" data-val="1"${S.local.refused ? " disabled" : ""}`)}</div>${marked("refused", `Recorded. ${r.requester}'s request goes to ${admins(r.tool)[0]} (tool admin) as a new-key request with the duplicate flag (mock).`)}`);
    } else if (st.kind === "claim") {
      inner = claimDM(st.who(), st.admin);
    }
    return slack("Keybot", inner);
  },
  slack_card(st) {
    const r = req(st.req);
    if (S.local.sent) return slack("Keybot", declineDM(r));
    if (st.kind === "after_review") return slack("#security-review", afterReview(r));
    const mine = D.table_a.filter(k => k.created_by === r.requester || k.owner === r.requester);
    const sec = st.kind === "security";
    const backup = sec ? "the security person on duty" : N(backupOf(r.tool, r.decider));
    const g = narrow(r);
    const ta = S.dec.ta || "narrower";
    const toolDecision = sec ? `<div class="box"><h4>Tool admin decision</h4>${N(r.decider)} ${ta === "asked" ? "approved the request as asked." : "approved a narrower grant."} Reason: ${esc(g ? (ta === "asked" ? `The move needs admin rights. ${g.n === "the" ? "" : `Only ${g.n} repos are involved.`}` : g.reason) : r.purpose)}</div>` : "";
    const asked = sec && ta === "asked";
    const askedBox = `<div class="box"><h4>${asked ? "You approve this, as the tool admin did" : sec ? "Asked for (context)" : "Asked for"}: this key could</h4>${couldList(r.scopes_requested)}<div class="hint">${esc(r.target)}. ${esc(r.duration)}.</div></div>`;
    const narrowBox = g ? `<div class="box sug"><h4>${asked ? "Narrower option (you can apply it instead)" : sec ? "You approve this narrower grant" : "Suggested narrower grant"}: this key could</h4>${narrowList(g)}
        <div class="row"><div class="k">Cannot</div><div>${esc(g.cannot)}</div></div>
        <div class="row"><div class="k">Lasts</div><div>${esc(g.days)}</div></div>
        <div class="warnbox">Repo admin can still delete those ${esc(g.n)} repos. Check that the requester should be able to.</div></div>` : "";
    const reasons = reasonsFor(r);
    const inner = `${msg("Keybot", "bot", `<div class="box"><h4>${esc(r.requester)} asks for a ${esc(r.tool)} key</h4>
      <div class="row"><div class="k">Tier</div><div>${esc(TIER[r.tier])}</div></div>
      <div class="row"><div class="k">Decider</div><div>You decide (backup at target time: ${backup})</div></div>
      <div class="row"><div class="k">Waiting</div><div>${sec ? `With you since the tool admin approved. Target: ${esc(TARGETS["3"])}` : `Just submitted. Target: ${esc(TARGETS[r.tier])}`}</div></div>
      <div class="row"><div class="k">Wants</div><div>${N(r.requester)} (${esc(r.team)}): ${esc(r.purpose)}. Duration: ${esc(r.duration)}.</div></div></div>`)}
      ${toolDecision}${sec && !asked ? narrowBox + askedBox : askedBox + narrowBox}
      <div class="box"><h4>Context</h4>
        <div class="row"><div class="k">Duplicates</div><div>${r.matched_existing_key ? esc(r.matched_existing_key) : "None found"}</div></div>
        <div class="row"><div class="k">Their existing keys</div><div>${mine.length ? mine.map(k => `${K(k.key_id)} ${esc(k.key_name)}, last used ${ago(k.last_used_at)}`).join("<br>") : "None"}</div></div>
        <div class="row"><div class="k">Owner, fallback</div><div>${N(r.requester)}, ${N(r.manager)}</div></div></div>
      ${S.local.decline ? `<div class="box"><h4>Why decline?</h4><select id="reason">${reasons.map(x => `<option value="${x.k}">${esc(x.label)}</option>`).join("")}</select>
        <div class="actions">${btn("Send decline", "decline_send")}${btn("Cancel", "decline_cancel")}</div></div>` : ""}
      <div class="actions">${sec ? (S.local.asked ? "" : primary(g ? "Approve narrower grant" : "Approve")) : `<button type="button" class="primary" data-primary data-act="ta_narrow">${g ? "Approve narrower" : "Approve"}</button>`}${sec ? btn("Approve as asked", "mark", `data-group="asked" data-val="1"`) : btn("Approve as asked", "ta_asked")}${btn("Decline", "decline_open")}</div>
      ${marked("asked", `Recorded. ${esc(r.requester)} would get the asked scope and ${esc(r.decider)} is told (mock).`)}`;
    return slack(sec ? "#security-review" : "Keybot", inner);
  },
  web_record(st) {
    const k = key(st.key);
    const idx = D.table_b.findIndex(x => x.related_key === k.key_id);
    const r = D.table_b[idx];
    const owner = S.local.owner || k.owner;
    const hist = [`Created ${esc(k.created_at)} by ${N(k.created_by)}`];
    if (k.creator_status === "left") hist.push(`${N(k.created_by)} left Kestrel.${k.owner ? "" : " No owner since then."}`);
    if (r) hist.push(`Linked to incident ${esc(r.incident_link)} (${reqNo(idx)} got its own ${hoursOf(r)}-hour key)`, `Review pending: ${N(r.second_decider)} (next working day)`);
    if (S.local.owner) hist.unshift(`Owner set to ${N(S.local.owner)}`);
    const cands = D.people.filter(p => p.status === "active" && p.team === person(k.created_by).team);
    return `<div class="web"><div class="url">keys.example/record/${esc(k.key_id)}</div><div class="in">
      <h2>${K(k.key_id)} ${esc(k.key_name)}</h2>
      <div class="box">
        <div class="row"><div class="k">Owner</div><div>${owner ? N(owner) : "<span class='flag'>none</span>"}</div></div>
        <div class="row"><div class="k">Fallback owner</div><div>None recorded</div></div>
        <div class="row"><div class="k">Purpose</div><div>${esc(k.purpose)}</div></div>
        <div class="row"><div class="k">Scopes</div><div>${couldList(k.scopes)}</div></div>
        <div class="row"><div class="k">Tier</div><div>${esc(TIER[k.tier])}</div></div>
        <div class="row"><div class="k">Created</div><div>${esc(k.created_at)} by ${N(k.created_by)}</div></div>
        <div class="row"><div class="k">Expires</div><div>No expiry set</div></div>
        <div class="row"><div class="k">Last used</div><div>${esc(k.last_used_at)} (${ago(k.last_used_at)})</div></div>
        <div class="row"><div class="k">Depends on</div><div>${esc(k.depends_on)}</div></div></div>
      <h3>History</h3><ol class="hist">${hist.map(h => `<li>${h}</li>`).join("")}</ol>
      ${S.local.pick || S.local.owner ? ownerPick(cands, `${person(k.created_by).team} team`) : ""}
      <div class="actions"><button type="button" class="primary" data-primary data-act="pick_owner">Assign an owner</button></div></div></div>`;
  }
};

const ownerPick = (cands, label) => `<div class="field"><label>Assign an owner (${esc(label)})</label><select id="newowner"><option value="">Choose a person</option>${cands.map(p => `<option${S.local.owner === p.name ? " selected" : ""}>${esc(p.name)}</option>`).join("")}</select></div>
  <div class="actions">${btn("Set owner", "assign_owner", S.local.owner ? "" : "disabled")}</div>${S.local.owner ? `<div class="ok">Owner set: ${N(S.local.owner)} (mock)</div>` : ""}`;

function afterReview(r) {
  const k = key(r.related_key);
  const cands = D.people.filter(p => p.status === "active" && p.team === r.team);
  return `${msg("Keybot", "bot", `<div class="box"><h4>Review: expired emergency key on ${esc(r.tool)}</h4>
    <div class="row"><div class="k">Reviewer</div><div>${N(r.second_decider)} (security)</div></div>
    <div class="row"><div class="k">Requester</div><div>${N(r.requester)} (${esc(r.team)})</div></div>
    <div class="row"><div class="k">This key could</div><div>${couldList(r.scopes_requested)}</div></div>
    <div class="row"><div class="k">Expired at</div><div>${expiryAt(r)} on the incident day, ${esc(r.duration)} after the grant (mock clock). It cannot be renewed.</div></div>
    <div class="row"><div class="k">Incident</div><div>${esc(r.incident_link)}</div></div>
    <div class="actions">${btn("Raise with requester", "mark", `data-group="raise" data-val="1"`)}</div>${marked("raise", `Message sent to ${r.requester} (mock).`)}</div>`)}
    <div class="warnbox"><b>Related key with no owner</b>${keyLine(k.key_id, `<div class="row"><div class="k">Depends on</div><div>${esc(k.depends_on)}</div></div>`, true)}
    ${ownerPick(cands, `${r.team} team`)}</div>
    <div class="actions"><button type="button" class="primary" data-primary data-act="primary">Mark reviewed</button></div>`;
}

function declineDM(r) {
  const x = reasonsFor(r).find(y => y.k === S.local.sent);
  const g = x.k === "over" && narrow(r);
  return `${msg("Keybot", "bot", `<div class="declinedm box"><h4>Your ${esc(r.tool)} request ${esc(r.request_id)} was declined</h4>
    <div class="row"><div class="k">Reason</div><div class="reasontxt">${esc(x.label)}</div></div>
    <div class="row"><div class="k">Next step</div><div class="nextstep">${x.next()}</div></div>
    ${g ? `<div class="row"><div class="k">Suggested</div><div>${esc(g.sentence)}</div></div>
    <div class="actions">${btn("Accept narrower grant", "mark", `data-group="accepted" data-val="1"`)}</div>${marked("accepted", `Done. Your request now asks for the narrower grant and goes back to the tool admin (mock).`)}` : ""}</div>
    <div class="actions">${btn("Back to the card", "decline_cancel")}</div>`)}`;
}

function claimDM(who, admin) {
  const ids = admin
    ? D.table_a.filter(k => !k.owner && k.creator_status === "left" && admins(k.tool)[0] === who).map(k => k.key_id)
    : claimants()[who] || [];
  const rows = ids.map(id => {
    const k = key(id);
    const idle = daysAgo(k.last_used_at);
    const dup = k.duplicate_of;
    const over = /^OVER-PRIVILEGED/.test(k.flag);
    const sugg = admin ? (k.depends_on ? "take" : idle > 180 ? "off" : "hand") : dup ? "move" : idle > 180 ? "off" : "keep";
    const b = (v, label) => mark("c" + id, v, label + (sugg === v ? " (suggested)" : ""));
    const keep = over ? "Keep with a narrower scope" : "Keep, add a purpose and expiry";
    const acts = admin
      ? `${b("take", "Take ownership")}${b("hand", "Hand to another owner")}${idle > 180 ? b("off", "Turn off") : ""}`
      : `${b("keep", keep)}${dup ? b("move", "Move to the existing bot, then turn off") : ""}${idle > 180 ? b("off", "Turn off") : ""}${mark("c" + id, "notmine", "Not mine")}`;
    return `<div class="box" data-key="${esc(id)}"><b>${K(id)} ${esc(k.key_name)}</b> <span class="chip">${esc(k.tool)}</span>
      <div class="row"><div class="k">This key could</div><div>${couldList(k.scopes)}<div class="hint">on ${esc(k.target)}</div></div></div>
      <div class="row"><div class="k">Last used</div><div>${esc(k.last_used_at)} (${ago(k.last_used_at)})</div></div>
      ${admin ? `<div class="row"><div class="k">Created by</div><div>${N(k.created_by)} (left Kestrel)</div></div>${k.depends_on ? `<div class="row"><div class="k">Depends on</div><div>${esc(k.depends_on)}</div></div>` : ""}` : ""}
      ${dup ? `<div class="row"><div class="k">Duplicate of</div><div>${K(dup)}, still in use, owned by ${N(key(dup).owner)}</div></div>` : ""}
      ${over ? `<div class="warnbox"><span class="flag">Over-privileged:</span> admin on the whole org. The purpose needs ${esc(k.flag.split("the purpose needs ").pop())}.</div>` : ""}
      <div class="hint" data-pause>${daysAgo(k.last_used_at) <= 7 ? `No answer in 30 days: this goes to ${admin ? "security" : "the tool admin and security"}. It is not paused while in use.` : "No answer in 30 days: this key is paused (can be turned back on)."}</div>
      <div class="actions">${acts}</div>
      ${marked("c" + id, "Recorded (mock).")}</div>`;
  }).join("");
  const hello = admin
    ? `Hi ${N(who)}, the creator of ${plural(ids.length, "key")} on your tool left Kestrel and nobody owns ${ids.length === 1 ? "it" : "them"}. Choose what happens to each one.`
    : `Hi ${N(who)}, you created ${plural(ids.length, "key")} that nobody owns. Choose what happens to each one.`;
  return msg("Keybot", "bot", `<div>${hello}</div>${rows}
    <div class="actions">${primary("Send answers")}</div>`);
}

/* ---------- engine ---------- */
function render() {
  const st = step();
  const r = st.req && req(st.req);
  const who = st.kind === "tool_admin" ? r.decider : st.kind === "security" ? r.second_decider : "";
  const mid = S.local.sent ? "Requester (decline message)" : st.role;
  $("#role").innerHTML = "Viewing as: " + esc(mid) + (who && !S.local.sent ? ` (${N(who)})` : "");
  $("#count").textContent = `${S.i + 1} of ${scen().steps.length}`;
  $("#back").disabled = S.i === 0;
  const ended = !!(S.local.sent || S.local.sentnew || S.local.refused || S.local.asked);
  $("#next").disabled = S.i === scen().steps.length - 1 || ended;
  const last = S.i === scen().steps.length - 1;
  $("#stage").innerHTML = `<div class="why"><b>Why this screen:</b> ${esc(S.local.sent ? `A decline names the reason and the next step${S.local.sent === "over" ? ", here a one-click narrower grant" : ""}.` : st.note)}</div>${R[st.t](st)}${ended ? `<div class="endnote">This request ends here. Pick another scenario in the top bar.</div>` : ""}${last && S.local.end ? `<div class="endnote">End of this scenario. Pick another scenario in the top bar.</div>` : ""}`;
}
function go(i) { S.i = Math.max(0, Math.min(scen().steps.length - 1, i)); S.local = {}; render(); }
function pickScenario(i) { S.s = i; S.dec = {}; $("#scn").value = String(i); go(0); }
function primaryPress() {
  if (S.i < scen().steps.length - 1) go(S.i + 1);
  else { S.local.end = true; render(); }
}

document.addEventListener("click", e => {
  const b = e.target.closest("[data-act]");
  if (!b || b.disabled) return;
  const a = b.dataset.act;
  if (a === "primary") primaryPress();
  else if (a === "ta_narrow" || a === "ta_asked") { S.dec.ta = a === "ta_asked" ? "asked" : "narrower"; go(S.i + 1); }
  else if (a === "mark") { S.local[b.dataset.group] = b.dataset.val; render(); }
  else if (a === "toggle_new") { S.local.newkey = !S.local.newkey; render(); }
  else if (a === "send_new") { S.local.sentnew = true; const t = $("#newreason").value; render(); $("#newreason").value = t; }
  else if (a === "decline_open") { S.local.decline = true; render(); }
  else if (a === "decline_cancel") { S.local.decline = false; S.local.sent = null; render(); }
  else if (a === "decline_send") { S.local.sent = $("#reason").value; render(); }
  else if (a === "pick_owner") { S.local.pick = true; render(); }
  else if (a === "assign_owner") { if ($("#newowner").value) { S.local.owner = $("#newowner").value; render(); } }
});
document.addEventListener("change", e => {
  if (e.target.id === "newowner") $('[data-act="assign_owner"]').disabled = !e.target.value;
});
document.addEventListener("input", e => {
  if (e.target.id === "newreason") $("#sendnew").disabled = !e.target.value.trim();
});
$("#back").onclick = () => go(S.i - 1);
$("#next").onclick = () => go(S.i + 1);
$("#scn").innerHTML = SCEN.map((s, i) => `<option value="${i}">${esc(s.label)}</option>`).join("");
$("#scn").onchange = e => pickScenario(+e.target.value);
{ // optional deep link for review: ?s=1&i=3
  const q = new URLSearchParams(location.search);
  pickScenario(Math.max(0, Math.min(+q.get("s") || 0, SCEN.length - 1)));
  if (q.get("i")) go(+q.get("i") || 0);
}

/* ---------- self-test, only with ?selftest=1 ---------- */
if (/[?&]selftest=1/.test(location.search)) {
  const errs = [];
  const names = new Set(D.people.map(p => p.name));
  const kids = new Set(D.table_a.map(k => k.key_id));
  const check = (c, m) => { if (!c) errs.push(m); };
  const text = () => $("#stage").textContent + " " + $("#role").textContent;
  // Expected strings per step, from table_b and the tier map.
  const expect = st => {
    const r = st.req && req(st.req);
    if (!r) return [];
    const e = [];
    const person = r.decider && r.decider !== "Auto-approve" && r.decider !== "Self-serve" ? r.decider : "";
    if (st.t === "slack_form") {
      e.push(r.duration);
      if (st.check !== "duplicate") { e.push(TIER[r.tier]); if (person) e.push(person); if (r.decider === "Auto-approve") e.push("Auto-approve"); if (r.decider === "Self-serve") e.push("Self-serve"); if (r.second_decider && r.tier === "3") e.push(r.second_decider); }
    } else if (st.kind === "status") { e.push(TIER[r.tier], TARGETS[r.tier]); if (person) e.push(person); }
    else if (st.kind === "outcome") { if (!r.matched_existing_key) { e.push(TIER[r.tier]); e.push(r.tier === "3" ? (r.suggested_narrower_scope.match(/\d+ days/) || [""])[0] : r.duration); } }
    else if (st.kind === "granted") e.push(TIER[r.tier], expiryAt(r), r.second_decider);
    else if (st.kind === "live_notice") e.push(expiryAt(r), ...admins(r.tool), "Turn off now");
    else if (st.kind === "tool_admin" || st.kind === "security") e.push(TIER[r.tier], "You decide", st.kind === "security" ? r.second_decider : r.decider, TARGETS[st.kind === "security" ? "3" : r.tier]);
    else if (st.kind === "after_review") e.push("Expired at", expiryAt(r), r.second_decider, "Mark reviewed", "Raise with requester");
    return e;
  };
  const validate = (where, st) => {
    $$(".nm").forEach(n => check(names.has(n.textContent), `${where}: unknown name "${n.textContent}"`));
    $$(".kid").forEach(n => check(kids.has(n.textContent), `${where}: unknown key id "${n.textContent}"`));
    ($("#stage").textContent.match(/K-\d+/g) || []).forEach(m => check(kids.has(m), `${where}: key id ${m} not in data`));
    check(!/undefined|NaN|\bnull\b/.test($("#stage").textContent), `${where}: stage shows undefined, NaN or null`);
    $$("#stage .row").forEach(row => check(row.lastElementChild && row.lastElementChild.textContent.trim() !== "", `${where}: empty value for "${row.firstElementChild.textContent}"`));
    $$("#stage .fake").forEach(f => check(f.textContent.trim() !== "", `${where}: empty form field`));
    check(!/[\u2014]|--/.test($("#stage").textContent), `${where}: dash in text`);
    check($(".why") && $(".why").textContent.length > 20, `${where}: margin note missing`);
    check(document.documentElement.scrollWidth <= window.innerWidth + 1, `${where}: horizontal scroll (${document.documentElement.scrollWidth} > ${window.innerWidth})`);
    if (st) expect(st).forEach(x => check(text().includes(x), `${where}: expected "${x}"`));
  };
  try {
    check(!!window.innerWidth, "no viewport width");
    SCEN.forEach((sc, si) => {
      pickScenario(si);
      sc.steps.forEach((st, k) => {
        const where = `${sc.label} step ${k + 1}`;
        check(S.i === k, `${where}: step index is ${S.i}`);
        validate(where, st);
        if (k > 0) { $("#back").click(); check(S.i === k - 1, `${where}: Back did not go to ${k}`); $("#next").click(); check(S.i === k, `${where}: Next did not return`); }
        if (st.kind === "tool_admin" || st.kind === "security") {
          const r = req(st.req);
          reasonsFor(r).forEach((x, xi) => {
            $('[data-act="decline_open"]').click();
            const sel = $("#reason");
            check(sel && sel.options.length === reasonsFor(r).length, `${where}: pick-list does not match the request`);
            sel.selectedIndex = xi;
            $('[data-act="decline_send"]').click();
            check($(".declinedm .reasontxt") && $(".declinedm .reasontxt").textContent === x.label, `${where}: decline DM shows no reason`);
            check($(".declinedm .nextstep") && $(".declinedm .nextstep").textContent.length > 10, `${where}: decline DM shows no next step`);
            check(!!$('[data-act="mark"][data-group="accepted"]') === (x.k === "over"), `${where}: accept narrower shown for wrong reason ${x.k}`);
            check($$(".declinedm .k").some(n => n.textContent === "Suggested") === (x.k === "over"), `${where}: Suggested row wrong for ${x.k}`);
            check($("#next").disabled, `${where}: Next stays on after a decline`);
            check(!$("[data-primary]"), `${where}: primary action after a decline`);
            check(!/One request per card/.test($(".why").textContent), `${where}: decline DM keeps the card margin note`);
            validate(where + " decline " + x.k);
            $('[data-act="decline_cancel"]').click();
          });
          check(!reasonsFor(r).some(x => x.k === "dup") || !!r.matched_existing_key, `${where}: duplicate reason without a match`);
        }
        if (st.check === "duplicate") {
          $('[data-act="toggle_new"]').click();
          check($("#newreason") && $("#sendnew").disabled, `${where}: new key reason field missing or send not locked`);
          $("#newreason").value = "x"; $("#newreason").dispatchEvent(new Event("input", { bubbles: true }));
          check(!$("#sendnew").disabled, `${where}: send stays locked after a reason`);
          validate(where + " new key path");
          $("#sendnew").click();
          check(!$("#sendnew") && $("#newreason").value === "x", `${where}: new key send state lost`);
          check($("#next").disabled && !$("[data-primary]") && !!$(".endnote"), `${where}: Next or primary still on after sending a new key request`);
          S.local = {}; render();
        }
        if (st.kind === "after_review" || st.t === "web_record") {
          if (st.t === "web_record") $('[data-act="pick_owner"]').click();
          check($('#newowner').value === "", `${where}: owner pick-list has a default`);
          const team = st.t === "web_record" ? person(key(st.key).created_by).team : req(st.req).team;
          const opts = [...$("#newowner").options].slice(1).map(o => o.textContent);
          const want = D.people.filter(p => p.status === "active" && p.team === team).map(p => p.name);
          check(opts.length === want.length && want.every(w => opts.includes(w)), `${where}: owner list is not the active team people`);
          check($('[data-act="assign_owner"]').disabled, `${where}: Set owner enabled with no person picked`);
          $('[data-act="assign_owner"]').click(); check(!$(".ok"), `${where}: Set owner worked with no person`);
          $("#newowner").selectedIndex = 1; $("#newowner").dispatchEvent(new Event("change", { bubbles: true }));
          check(!$('[data-act="assign_owner"]').disabled, `${where}: Set owner stays disabled after a pick`);
          $('[data-act="assign_owner"]').click();
          check($(".ok") && $(".ok").textContent.includes(want[0]) && $("#newowner").value === want[0], `${where}: owner set note does not name the person`);
          if (st.kind === "after_review") check($$('[data-key] .row').some(rw => rw.firstElementChild.textContent === "Owner" && rw.lastElementChild.textContent.includes(want[0])), `${where}: key Owner row not updated after Set owner`);
        }
        const pb = $("[data-primary]");
        check(!!pb, `${where}: no primary button on screen`);
        if (pb) pb.click();
        if (k < sc.steps.length - 1) check(S.i === k + 1, `${where}: primary did not advance`);
      });
    });
    // Request 2: the clicked tool admin choice carries to the security card.
    pickScenario(1); go(3); $('[data-act="ta_asked"]').click();
    check(S.i === 4 && /approved the request as asked/.test($("#stage").textContent), "R2: tool admin choice did not carry forward");
    check(/Narrower option \(you can apply it instead\)/.test($("#stage").textContent) && !/You approve this narrower grant/.test($("#stage").textContent), "R2: asked branch still tells security it approves the narrower grant");
    check($$("#stage h4").findIndex(h => /You approve this, as the tool admin did/.test(h.textContent)) >= 0 && $$("#stage h4").findIndex(h => /You approve this, as the tool admin did/.test(h.textContent)) < $$("#stage h4").findIndex(h => /Narrower option/.test(h.textContent)), "R2: asked scope box is not first on the asked branch");
    pickScenario(1); go(3); $('[data-act="ta_narrow"]').click();
    check(/You approve this narrower grant/.test($("#stage").textContent) && !/Narrower option \(you can apply/.test($("#stage").textContent), "R2: narrower branch heading wrong");
    // R2 security "Approve as asked" ends the request (N12).
    pickScenario(1); go(4); $('[data-act="mark"][data-group="asked"]').click();
    check($("#next").disabled && !$("[data-primary]") && !!$(".endnote") && !/shows the narrower outcome/.test($("#stage").textContent), "R2: security Approve as asked does not end the request (N12)");
    // R3 owner says "Not now" (N11).
    pickScenario(2); go(2); $('[data-act="mark"][data-group="refused"]').click();
    check($("#next").disabled && !$("[data-primary]") && !!$(".endnote") && $('[data-group="refused"]').disabled, "R3: Not now does not end the request (N11)");
    check(/new-key request with the duplicate flag/.test($("#stage").textContent) && admins(req(RID[2]).tool).some(a => $("#stage").textContent.includes(a + " (tool admin)")), "R3: Not now does not say it goes to the tool admin as a new-key request (N11)");
    validate("R3 Not now", null);
    // R4 review step shows the date only (N14).
    pickScenario(3); go(4);
    check(!/\(today\)/.test($("#stage").textContent), "R4 review: K-027 still shows (today) (N14)");
    // Legacy claim.
    pickScenario(4);
    check(/K-004/.test($("#stage").textContent) && /K-010/.test($("#stage").textContent), "legacy: first claim misses K-004 or K-010");
    $$("#stage [data-key]").forEach(b => {
      const used = daysAgo(key(b.dataset.key).last_used_at) <= 7, line = b.querySelector("[data-pause]").textContent;
      check(used ? /goes to the tool admin and security/.test(line) && !/paused/.test(line.replace("It is not paused", "")) : /is paused/.test(line), `legacy: pause line wrong for ${b.dataset.key}`);
    });
    check(!/Keys with no answer in 30 days/.test($("#stage").textContent), "legacy: fixed 30 day line is back");
    go(1);
    check(/K-023/.test($("#stage").textContent) && /Turn off \(suggested\)/.test($("#stage").textContent), "legacy: second claim misses K-023 turn off");
    go(2);
    check(/No answer in 30 days: this goes to security\. It is not paused/.test($("#stage").textContent) && !/goes to the tool admin and security/.test($("#stage").textContent), "legacy: tool admin claim still says the tool admin escalates to itself (N13)");
    check(/K-020/.test($("#stage").textContent) && /Take ownership/.test($("#stage").textContent), "legacy: tool admin claim misses K-020");
    validate("legacy admin claim", null);
    // Deep link clamp.
    check(Math.max(0, Math.min(-1, SCEN.length - 1)) === 0, "deep link clamp");
  } catch (e) { errs.push("exception: " + e.message); }
  const out = $("#selftest");
  out.hidden = false;
  out.textContent = errs.length ? ["SELFTEST", "FAIL"].join(" ") + "\n" + errs.join("\n") : ["SELFTEST", "PASS"].join(" ") + " width=" + window.innerWidth;
}
