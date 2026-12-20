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

// Copy from the roles note. Target times are not in the JSON, keyed by the tier value from the data.
const TARGETS = { "1": "under 5 minutes", "2": "median under 4 working hours", "3": "median under 1 working day", "Emergency": "instant" };
const STAGES = ["Submitted", "With tool admin", "With security", "Ready"];

// Plain-words catalog: scope token to what the key could do. danger marks the part to flag.
const WORDS = {
  "admin:org": ["Do anything in the whole GitHub org: manage members, settings and every repo", true],
  "repo": ["Read and change code in every repo", true],
  "delete_repo": ["Delete repositories", true],
  "chat:write": ["Post messages as a bot", false],
  "channels:read": ["See the list of channels", false],
  "read opportunities": ["Read sales opportunities (stage, amount, close date)", false],
  "webhook_endpoints:write": ["Create and change the endpoints that receive payment events", true],
  "charges:read": ["Read payment charges", true],
  "customers:read": ["Read customer records", true]
};
const tokens = s => String(s).replace(/\(.*?\)/g, "").split(";").map(t => t.trim()).filter(Boolean);
const couldList = scopes => `<ul class="could">${tokens(scopes).map(t => {
  const w = WORDS[t];
  return w ? `<li>${w[1] ? `<span class="flag">${esc(w[0])}</span> <span class="chip warn">high risk</span>` : esc(w[0])} <span class="chip">${esc(t)}</span></li>`
    : `<li>${esc(t)} <span class="chip">not in the tool catalog yet</span></li>`;
}).join("")}</ul>`;

const REASONS = [
  ["Asks for more than the purpose needs", "Ask again with a narrower scope. The suggested narrower grant is in this message."],
  ["A key already does this", "Ask the owner of the existing key to add your service. No new key is needed."],
  ["Missing detail on target or purpose", "Reply in this thread with the target and purpose, then submit again."],
  ["Not allowed for this tool", "Talk to the tool admin about another way to reach the same goal."]
];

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
    { t: "slack_dm", kind: "status", req: RID[0], stage: 3, role: "Requester", note: "A low-risk request has no human step, so the answer arrives with the key in minutes." },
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
    { t: "slack_card", kind: "after_review", req: RID[3], role: "Security", note: "Next working day: review the grant, turn it off if needed, and fix the ownerless key the incident touched." }
  ] },
  { id: "legacy", label: "Legacy claim", steps: [
    { t: "slack_dm", kind: "claim", who: () => key("K-004").created_by, role: "Engineer who created keys", note: "Existing keys with no owner go to the person who created them, one message with a choice per key." },
    { t: "slack_dm", kind: "claim", who: () => key("K-023").created_by, role: "Engineer who created keys", note: "Same message, different keys: here the best answer is to turn the key off." }
  ] },
  { id: "record", label: "Key record", steps: [
    { t: "web_record", key: RELATED, role: "Anyone with access", note: "One page per key: owner, purpose, scopes, expiry and every decision. Built only from recorded facts." }
  ] }
];

/* ---------- state ---------- */
const S = { s: 0, i: 0, local: {} };
const scen = () => SCEN[S.s];
const step = () => scen().steps[S.i];

/* ---------- shared pieces ---------- */
function preview(r, newKeyPath) {
  const lines = [];
  const em = r.tier === "Emergency";
  lines.push(["Tier", esc(r.tier)]);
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
const keyLine = (id, extra = "") => {
  const k = key(id);
  return `<div class="box" data-key="${esc(id)}"><b>${K(id)} ${esc(k.key_name)}</b> <span class="chip">${esc(k.tool)}</span>
    <div class="row"><div class="k">Owner</div><div>${k.owner ? N(k.owner) : "<span class='flag'>no owner</span>"}</div></div>
    <div class="row"><div class="k">Created by</div><div>${N(k.created_by)} (${esc(k.creator_status)})</div></div>
    <div class="row"><div class="k">Last used</div><div>${esc(k.last_used_at)} (${daysAgo(k.last_used_at)} days ago)</div></div>${extra}</div>`;
};
const msg = (name, role, inner) => `<div class="msg"><div class="av">${esc(role)}</div><div class="body"><div class="who">${name}</div>${inner}</div></div>`;
const slack = (chan, inner) => `<div class="slack"><aside class="side"><div class="on">${esc(chan)}</div><div>Channels</div><div>Direct messages</div><div>Keybot</div></aside><div class="pane">${inner}</div></div>`;
const btn = (label, act, extra = "", cls = "") => `<button type="button" class="${cls}" data-act="${act}" ${extra}>${esc(label)}</button>`;
const primary = label => `<button type="button" class="primary" data-primary data-act="primary">${esc(label)}</button>`;
const tracker = at => `<div class="track">${STAGES.map((s, i) => `<span class="${i < at ? "done" : i === at ? "now" : ""}">${s}</span>`).join("")}</div>`;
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
        <div>Unused for ${daysAgo(k.last_used_at)} days and nobody owns it. It reads different objects than this request, so reuse is not offered. Your request goes ahead.</div>
        <div class="actions">${mark("own", "claim", "Claim it")} ${mark("own", "off", "Turn it off")}</div>${marked("own", "Recorded for the owner follow-up (mock).")}</div>`;
    }
    if (st.check === "duplicate") {
      check = `<div class="box"><h4>A key already does this</h4><div>${matches.length} existing keys post to ${esc(r.target)} with the same scopes.</div>${matches.map(m => keyLine(m)).join("")}
        <div class="actions">${primary("Ask the owner to add your service to the existing bot")}${btn("I need a new key", "toggle_new")}</div>
        <div class="hint">No secret is shared. Reuse is the default.</div>
        ${S.local.newkey ? `<div class="field"><label>Why do you need a new key? (required)</label><textarea id="newreason" rows="2" placeholder="Required"></textarea></div>${preview(r, true)}<div class="actions"><button type="button" id="sendnew" disabled data-act="send_new">Send to tool admin</button></div>${marked("sentnew", "Sent to the tool admin (mock).")}` : ""}</div>`;
    }
    if (st.check === "emergency") {
      check = `<div class="box"><h4>Duplicate check (never blocks an emergency)</h4><div>No existing key matches this request.</div>${keyLine(r.related_key, "<div class='row'><div class='k'>Related</div><div>Same tool. The incident touches this key. It has no owner.</div></div>")}</div>`;
    }
    const acts = tokens(r.scopes_requested).map(t => (WORDS[t] ? WORDS[t][0] : t)).join("; ");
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
      inner = msg("Keybot", "bot", `<div>Request ${esc(r.request_id)} for ${esc(r.tool)} is submitted.</div>${tracker(st.stage)}
        <div class="hint">Target time: ${esc(TARGETS[r.tier] || "")}. ${r.decider && r.decider !== "Auto-approve" ? `With ${N(r.decider)}.` : ""}</div>
        <div class="actions">${primary("Continue")}</div>`);
    } else if (st.kind === "outcome") {
      const m = r.matched_existing_key ? r.matched_existing_key.split(";") : [];
      const owner = m.length ? key(m[0]).owner : "";
      const linked = r.related_key ? `<div class="box">${r.tier === "1" ? "Your other unused key on this tool:" : "Related key:"}${keyLine(r.related_key)}</div>` : "";
      inner = msg("Keybot", "bot", `<div class="box"><h4>${esc(r.outcome)}</h4>
        <div class="row"><div class="k">Tool</div><div>${esc(r.tool)}</div></div>
        <div class="row"><div class="k">Grant</div><div>${esc(r.tier === "3" ? r.suggested_narrower_scope : r.tier === "2" && m.length ? r.suggested_narrower_scope : r.scopes_requested)}</div></div>
        ${m.length ? `<div class="row"><div class="k">Existing key</div><div>${K(m[0])} owned by ${N(owner)}</div></div>` : ""}
        <div class="row"><div class="k">Next step</div><div>${r.tier === "3" ? "Your key is issued as an app token, not a personal one. Renew by owner confirmation before it ends." : m.length ? "Use the existing bot once the owner confirms. No new key to track." : "Use the key. You are its owner. Renewal asks you to confirm."}</div></div></div>${r.tier === "1" ? linked : ""}
        <div class="actions">${primary("Done")}</div>`);
    } else if (st.kind === "granted") {
      const hrs = parseInt(r.duration, 10);
      inner = msg("Keybot", "bot", `<div class="box"><h4>Emergency key ready for ${esc(r.tool)}</h4>
        <div class="row"><div class="k">Grant</div><div>${esc(r.suggested_narrower_scope)}</div></div>
        <div class="row"><div class="k">Expires in</div><div class="count">${hrs}:00:00 (countdown starts now, no renewal)</div></div>
        <div class="row"><div class="k">Incident</div><div>${esc(r.incident_link)}</div></div></div>
        <div class="box">${esc(r.outcome)}. ${N(r.second_decider)} (security) reviews this next working day.</div>
        <div class="actions">${primary("Continue")}</div>`);
    } else if (st.kind === "owner_ask") {
      const m = r.matched_existing_key.split(";");
      const own = key(m[0]);
      inner = msg("Keybot", "bot", `<div>Hi ${N(own.owner)}, ${N(r.requester)} (${esc(r.team)}) asks to add a service to ${K(own.key_id)} ${esc(own.key_name)}.</div>
        <div class="box"><div class="row"><div class="k">Service</div><div>${esc(r.purpose)}</div></div><div class="row"><div class="k">Add</div><div>${esc(r.suggested_narrower_scope)}</div></div></div>
        ${keyLine(m[1], "<div class='row'><div class='k'>Note</div><div>This duplicate also posts to the same channel. It can be turned off after its creator claims it.</div></div>")}
        <div class="actions">${primary("Add the service")}${mark("own", "no", "Not now")}</div>${marked("own", "Recorded (mock).")}`);
    } else if (st.kind === "claim") {
      inner = claimDM(st.who());
    }
    return slack("Keybot", inner);
  },
  slack_card(st) {
    const r = req(st.req);
    if (S.local.sent) return slack("Keybot", declineDM(r));
    const mine = D.table_a.filter(k => k.created_by === r.requester || k.owner === r.requester);
    const decider = st.kind === "security" ? r.second_decider : r.decider;
    let inner = "";
    if (st.kind === "after_review") return slack("#security-review", afterReview(r));
    const toolDecision = st.kind === "security" ? `<div class="box"><h4>Tool admin decision</h4>${N(r.decider)}: Approved narrower. Reason: the narrower grant fits the purpose, "${esc(r.purpose)}".</div>` : "";
    inner = `${msg("Keybot", "bot", `<div class="box"><h4>${esc(r.requester)} asks for a ${esc(r.tool)} key</h4>
      <div class="row"><div class="k">Decider</div><div>${N(decider)}</div></div>
      <div class="row"><div class="k">Backup at target time</div><div>${st.kind === "security" ? "security person on duty" : N(backupOf(r.tool, r.decider))}</div></div>
      <div class="row"><div class="k">Waiting</div><div>Just submitted. Target: ${esc(TARGETS[st.kind === "security" ? "3" : r.tier])}</div></div>
      <div class="row"><div class="k">Wants</div><div>${N(r.requester)} (${esc(r.team)}): ${esc(r.purpose)}. Duration: ${esc(r.duration)}.</div></div></div>`)}
      ${toolDecision}
      <div class="box"><h4>This key could:</h4>${couldList(r.scopes_requested)}</div>
      <div class="cols"><div class="opt"><b>Asked for</b><div>${esc(r.scopes_requested)}</div><div>${esc(r.target)}</div><div>${esc(r.duration)}</div></div>
      <div class="opt sug"><b>Suggested narrower grant</b><div>${esc(r.suggested_narrower_scope)}</div></div></div>
      <div class="box"><h4>Context</h4>
        <div class="row"><div class="k">Duplicates</div><div>${r.matched_existing_key ? esc(r.matched_existing_key) : "None found"}</div></div>
        <div class="row"><div class="k">Their existing keys</div><div>${mine.length ? mine.map(k => `${K(k.key_id)} ${esc(k.key_name)}, last used ${daysAgo(k.last_used_at)} days ago`).join("<br>") : "None"}</div></div>
        <div class="row"><div class="k">Owner, fallback</div><div>${N(r.requester)}, ${N(r.manager)}</div></div></div>
      ${S.local.decline ? `<div class="box"><h4>Why decline?</h4><select id="reason">${REASONS.map(([a]) => `<option>${esc(a)}</option>`).join("")}</select>
        <div class="actions">${btn("Send decline", "decline_send")}${btn("Cancel", "decline_cancel")}</div></div>` : ""}
      <div class="actions">${primary(st.kind === "security" ? "Approve narrower grant" : "Approve narrower")}${btn("Approve as asked", "mark", `data-group="asked" data-val="1"`)}${btn("Decline", "decline_open")}<button type="button" disabled title="No key exists yet">Open key record</button></div>
      ${marked("asked", "Recorded. The tool admin sees that the narrower option was offered (mock).")}`;
    return slack(st.kind === "security" ? "#security-review" : "Keybot", inner);
  },
  web_record(st) {
    const k = key(st.key);
    const r = D.table_b.find(x => x.related_key === k.key_id);
    const hist = [`Created ${esc(k.created_at)} by ${N(k.created_by)}`, `Creator left (${N(k.created_by)}, ${esc(person(k.created_by).status)}); owner empty`];
    if (r) hist.push(`Emergency grant on ${esc(k.tool)} for ${esc(r.request_id)}: ${N(r.requester)} with ${esc(r.incident_link)}, ${esc(r.duration)}`, `Review pending: ${N(r.second_decider)} (next working day)`);
    return `<div class="web"><div class="url">keys.example/record/${esc(k.key_id)}</div><div class="in">
      <h2>${K(k.key_id)} ${esc(k.key_name)}</h2>
      <div class="box">
        <div class="row"><div class="k">Owner</div><div>${k.owner ? N(k.owner) : "<span class='flag'>none</span>"}</div></div>
        <div class="row"><div class="k">Fallback owner</div><div>None recorded</div></div>
        <div class="row"><div class="k">Purpose</div><div>${esc(k.purpose)}</div></div>
        <div class="row"><div class="k">Scopes</div><div>${couldList(k.scopes)}</div></div>
        <div class="row"><div class="k">Tier</div><div>${esc(k.tier)}</div></div>
        <div class="row"><div class="k">Created</div><div>${esc(k.created_at)} by ${N(k.created_by)}</div></div>
        <div class="row"><div class="k">Expires</div><div>No expiry set</div></div>
        <div class="row"><div class="k">Last used</div><div>${esc(k.last_used_at)} (${daysAgo(k.last_used_at)} days ago)</div></div>
        <div class="row"><div class="k">Depends on</div><div>${esc(k.depends_on)}</div></div></div>
      <h3>History</h3><ol class="hist">${hist.map(h => `<li>${h}</li>`).join("")}</ol>
      <div class="actions">${primary("Assign an owner")}</div></div></div>`;
  }
};

function afterReview(r) {
  const k = key(r.related_key);
  const team = r.team; // key area follows the requester's team
  const cands = D.people.filter(p => p.status === "active" && p.team === team);
  return `${msg("Keybot", "bot", `<div class="box"><h4>Review: emergency grant on ${esc(r.tool)}</h4>
    <div class="row"><div class="k">Reviewer</div><div>${N(r.second_decider)} (security)</div></div>
    <div class="row"><div class="k">Requester</div><div>${N(r.requester)} (${esc(r.team)})</div></div>
    <div class="row"><div class="k">Grant</div><div>${esc(r.suggested_narrower_scope)}, ${esc(r.duration)}</div></div>
    <div class="row"><div class="k">Incident</div><div>${esc(r.incident_link)}</div></div>
    <div class="actions">${btn("Turn off now", "mark", `data-group="off" data-val="1"`)}</div>${marked("off", "Key turned off and logged (mock).")}</div>`)}
    <div class="warnbox"><b>Related key with no owner</b>${keyLine(k.key_id, `<div class="row"><div class="k">Depends on</div><div>${esc(k.depends_on)}</div></div>`)}
    <div class="field"><label>Assign an owner (${esc(team)} team)</label><select id="newowner"><option value="">Choose a person</option>${cands.map(p => `<option>${esc(p.name)}</option>`).join("")}</select></div>
    <div class="actions">${btn("Assign an owner", "assign_owner")}</div>${marked("owner", "Owner set (mock).")}</div>
    <div class="actions">${primary("Mark reviewed")}</div>`;
}

function declineDM(r) {
  const [reason, next] = REASONS.find(x => x[0] === S.local.sent) || REASONS[0];
  return `${msg("Keybot", "bot", `<div class="declinedm box"><h4>Your ${esc(r.tool)} request ${esc(r.request_id)} was declined</h4>
    <div class="row"><div class="k">Reason</div><div class="reasontxt">${esc(reason)}</div></div>
    <div class="row"><div class="k">Next step</div><div class="nextstep">${esc(next)}</div></div>
    <div class="row"><div class="k">Suggested</div><div>${esc(r.suggested_narrower_scope)}</div></div></div>
    <div class="actions">${btn("Back to the card", "decline_cancel")}</div>`)}`;
}

function claimDM(who) {
  const ids = claimants()[who] || [];
  const rows = ids.map(id => {
    const k = key(id);
    const idle = daysAgo(k.last_used_at);
    const dup = k.duplicate_of;
    const over = /^OVER-PRIVILEGED/.test(k.flag);
    const narrower = over ? k.flag.split("the purpose needs ").pop() : "";
    const sugg = dup ? "move" : idle > 180 ? "off" : "keep";
    const b = (v, label, extra = "") => mark("c" + id, v, label + (sugg === v ? " (suggested)" : "") + extra);
    return `<div class="box" data-key="${esc(id)}"><b>${K(id)} ${esc(k.key_name)}</b> <span class="chip">${esc(k.tool)}</span>
      <div class="row"><div class="k">Does</div><div>${esc(k.scopes)} on ${esc(k.target)}</div></div>
      <div class="row"><div class="k">Last used</div><div>${esc(k.last_used_at)} (${idle} days ago)</div></div>
      ${dup ? `<div class="row"><div class="k">Duplicate of</div><div>${K(dup)}, still in use, owned by ${N(key(dup).owner)}</div></div>` : ""}
      ${over ? `<div class="warnbox"><span class="flag">Over-privileged:</span> admin on the whole org. The purpose needs ${esc(narrower)}.</div>` : ""}
      <div class="actions">${b("keep", "Keep, add purpose and expiry", over ? ", narrower scope" : "")}${dup ? b("move", "Move to the existing bot, then turn off") : ""}${idle > 180 ? b("off", "Turn off") : ""}${mark("c" + id, "notmine", "Not mine")}</div>
      ${marked("c" + id, "Recorded (mock).")}</div>`;
  }).join("");
  return msg("Keybot", "bot", `<div>Hi ${N(who)}, you created ${ids.length} key${ids.length === 1 ? "" : "s"} that nobody owns. Tell us what each one is for.</div>${rows}
    <div class="actions">${primary("Send answers")}</div>`);
}

/* ---------- engine ---------- */
function render() {
  const st = step();
  const mid = S.local.sent ? "Requester (decline message)" : st.role;
  $("#role").textContent = "Viewing as: " + mid;
  $("#count").textContent = `${S.i + 1} of ${scen().steps.length}`;
  $("#back").disabled = S.i === 0;
  $("#next").disabled = S.i === scen().steps.length - 1;
  const last = S.i === scen().steps.length - 1;
  $("#stage").innerHTML = `<div class="why"><b>Why this screen:</b> ${esc(st.note)}</div>${R[st.t](st)}${last && S.local.end ? `<div class="endnote">End of this scenario. Pick another scenario in the top bar.</div>` : ""}`;
}
function go(i) { S.i = Math.max(0, Math.min(scen().steps.length - 1, i)); S.local = {}; render(); }
function pickScenario(i) { S.s = i; $("#scn").value = String(i); go(0); }
function primaryPress() {
  if (S.i < scen().steps.length - 1) go(S.i + 1);
  else { S.local.end = true; render(); }
}

document.addEventListener("click", e => {
  const b = e.target.closest("[data-act]");
  if (!b || b.disabled) return;
  const a = b.dataset.act;
  if (a === "primary") primaryPress();
  else if (a === "mark") { S.local[b.dataset.group] = b.dataset.val; render(); }
  else if (a === "toggle_new") { S.local.newkey = !S.local.newkey; render(); }
  else if (a === "send_new") { S.local.sentnew = true; const t = $("#newreason").value; render(); $("#newreason").value = t; }
  else if (a === "decline_open") { S.local.decline = true; render(); }
  else if (a === "decline_cancel") { S.local.decline = false; S.local.sent = null; render(); }
  else if (a === "decline_send") { S.local.sent = $("#reason").value; render(); }
  else if (a === "assign_owner") { if ($("#newowner").value) { S.local.owner = $("#newowner").value; render(); } }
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
  pickScenario(Math.min(+q.get("s") || 0, SCEN.length - 1));
  if (q.get("i")) go(+q.get("i"));
}

/* ---------- self-test, only with ?selftest=1 ---------- */
if (/[?&]selftest=1/.test(location.search)) {
  const errs = [];
  const names = new Set(D.people.map(p => p.name));
  const kids = new Set(D.table_a.map(k => k.key_id));
  const check = (c, m) => { if (!c) errs.push(m); };
  const validate = where => {
    $$(".nm").forEach(n => check(names.has(n.textContent), `${where}: unknown name "${n.textContent}"`));
    $$(".kid").forEach(n => check(kids.has(n.textContent), `${where}: unknown key id "${n.textContent}"`));
    ($("#stage").textContent.match(/K-\d+/g) || []).forEach(m => check(kids.has(m), `${where}: key id ${m} not in data`));
    check($(".why") && $(".why").textContent.length > 20, `${where}: margin note missing`);
    check(document.documentElement.scrollWidth <= window.innerWidth + 1, `${where}: horizontal scroll (${document.documentElement.scrollWidth} > ${window.innerWidth})`);
  };
  try {
    SCEN.forEach((sc, si) => {
      pickScenario(si);
      sc.steps.forEach((st, k) => {
        const where = `${sc.label} step ${k + 1}`;
        check(S.i === k, `${where}: step index is ${S.i}`);
        validate(where);
        if (st.kind === "tool_admin" || st.kind === "security") {
          const declineAll = () => {
            $('[data-act="decline_open"]').click();
            const sel = $("#reason");
            check(sel && sel.options.length > 1, `${where}: no reason pick-list`);
            sel.selectedIndex = 1;
            $('[data-act="decline_send"]').click();
            check($(".declinedm .reasontxt") && $(".declinedm .reasontxt").textContent === REASONS[1][0], `${where}: decline DM shows no reason`);
            check($(".declinedm .nextstep") && $(".declinedm .nextstep").textContent.length > 10, `${where}: decline DM shows no next step`);
            validate(where + " decline");
            $('[data-act="decline_cancel"]').click();
          };
          declineAll();
        }
        if (st.check === "duplicate") {
          $('[data-act="toggle_new"]').click();
          check($("#newreason") && $("#sendnew").disabled, `${where}: new key reason field missing or send not locked`);
          $("#newreason").value = "x"; $("#newreason").dispatchEvent(new Event("input", { bubbles: true }));
          check(!$("#sendnew").disabled, `${where}: send stays locked after a reason`);
          validate(where + " new key path");
          $('[data-act="toggle_new"]').click();
        }
        if (st.kind === "after_review") {
          check($('#newowner').value === "", `${where}: owner pick-list has a default`);
          const opts = [...$("#newowner").options].slice(1).map(o => o.textContent);
          const want = D.people.filter(p => p.status === "active" && p.team === req(st.req).team).map(p => p.name);
          check(opts.length === want.length && want.every(w => opts.includes(w)), `${where}: owner list is not the active team people`);
        }
        const pb = $("[data-primary]");
        check(!!pb, `${where}: no primary button on screen`);
        if (pb) pb.click();
        if (k < sc.steps.length - 1) check(S.i === k + 1, `${where}: primary did not advance`);
      });
    });
    const claim = SCEN[4];
    pickScenario(4);
    check(/K-004/.test($("#stage").textContent) && /K-010/.test($("#stage").textContent), "legacy: first claim misses K-004 or K-010");
    go(1);
    check(/K-023/.test($("#stage").textContent) && /Turn off \(suggested\)/.test($("#stage").textContent), "legacy: second claim misses K-023 turn off");
  } catch (e) { errs.push("exception: " + e.message); }
  const out = $("#selftest");
  out.hidden = false;
  out.textContent = errs.length ? ["SELFTEST", "FAIL"].join(" ") + "\n" + errs.join("\n") : ["SELFTEST", "PASS"].join(" ");
}
