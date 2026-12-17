// Supabase Edge Function — form-notify
// One email notifier for the portal's request and sign-up forms.
//
// A database trigger (public.notify_form_submission) calls this with
// { "table": "<table>", "id": <row id> } right after a form row is saved.
// The function re-reads that row with the service role, so the email can
// only ever contain a real, just-submitted row (rows older than 15 minutes
// are refused, so old rows can't be re-sent). It then emails the people
// listed for that form below, through Resend, from noreply@dlakappa.org.
//
// To change who gets a form's email, edit FORMS below and redeploy.

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

const FROM_ADDRESS = "noreply@dlakappa.org";
const MAX_AGE_MS = 15 * 60 * 1000;

type Row = Record<string, unknown>;
type Form = {
  title: string;          // shown in the email header
  sender: string;         // display name in the From line
  ref: string;            // reference prefix, e.g. DLA-BR
  to: string[];
  subject: (r: Row) => string;
  admin?: string;         // admin page link for the footer
};

const FINANCE = ["koe@dlakappa.org", "emit84@att.net"];

const FORMS: Record<string, Form> = {
  budget_requests: {
    title: "Committee Budget Request", sender: "DLA Budget Requests", ref: "DLA-BR", to: FINANCE,
    subject: (r) => `[Budget Request] ${r.committee ?? "Committee"} — ${r.purpose ?? "New request"}`,
    admin: "/portal/admin-budget.html",
  },
  payment_requests: {
    title: "Payment Request", sender: "DLA Payment Requests", ref: "DLA-PR", to: FINANCE,
    subject: (r) => `[Payment Request] ${r.committee ?? "Committee"} — ${r.payee_name ?? "Payee"}`,
    admin: "/portal/admin.html",
  },
  reimbursement_requests: {
    title: "Member Reimbursement Request", sender: "DLA Reimbursement Requests", ref: "DLA-RR", to: FINANCE,
    subject: (r) => `[Reimbursement Request] ${r.full_name ?? "Member"} — ${r.event_name ?? "Event"}`,
    admin: "/portal/admin.html",
  },
  flyer_requests: {
    title: "Flyer Request", sender: "DLA Flyer Requests", ref: "DLA-FR", to: FINANCE,
    subject: (r) => `[Flyer Request] ${r.event_name ?? "Event"} — needed by ${r.deadline_date ?? "TBD"}`,
    admin: "/portal/admin-flyer-requests.html",
  },
  new_candidate_forms: {
    title: "New Candidate Information", sender: "DLA Membership", ref: "DLA-NC", to: ["membership@dlakappa.org"],
    subject: (r) => `[New Candidate] ${name(r)}`,
  },
  reclamation_forms: {
    title: "Reclamation Form", sender: "DLA Reclamation", ref: "DLA-RC", to: ["reclamation@dlakappa.org"],
    subject: (r) => `[Reclamation] ${name(r)}`,
  },
  committee_signups: {
    title: "Committee Sign-Up", sender: "DLA Committee Sign-Up", ref: "DLA-CS",
    to: ["operations@dlakappa.org", "vicepolemarch@dlakappa.org"],
    subject: (r) => `[Committee Sign-Up] ${name(r)}`,
  },
  post_event_summaries: {
    title: "Post Event Summary", sender: "DLA Post Event Summary", ref: "DLA-PE",
    to: ["report@dlakappa.org", "kor@dlakappa.org"],
    subject: (r) => `[Post Event Summary] ${r.event_title ?? "Event"} — ${r.committee_name ?? ""}`.replace(/ — $/, ""),
  },
  business_directory: {
    title: "Member Business Registry Listing", sender: "DLA Business Registry", ref: "DLA-BIZ",
    to: ["webmaster@dlakappa.org", "operations@dlakappa.org"],
    subject: (r) => `[Business Registry] ${r.business_name ?? "New listing"} — ${name(r)}`,
  },
};

// Columns never shown in the email
const SKIP = new Set(["id", "created_at", "updated_at", "status", "member_id", "user_id"]);
// Columns that hold the submitter's email (used as Reply-To)
const EMAIL_FIELDS = ["email", "owner_email", "biz_email"];
const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

const LABELS: Record<string, string> = {
  ec_name: "Emergency contact", ec_phone: "Emergency contact phone", sm_facebook: "Facebook",
  sm_instagram: "Instagram", sm_twitter: "X / Twitter", sm_linkedin: "LinkedIn", sm_tiktok: "TikTok",
  biz_phone: "Business phone", biz_email: "Business email", pay_method: "Payment method",
  bs_degree: "Bachelor's degree", bs_school: "Bachelor's school", bs_grad_date: "Bachelor's grad date",
  ms_degree: "Master's degree", ms_school: "Master's school", ms_grad_date: "Master's grad date",
  prof_degree: "Professional degree", prof_school: "Professional school", prof_grad_date: "Professional grad date",
  rep_first_name: "Representative first name", rep_last_name: "Representative last name",
  dla_member: "DLA member", active_all_levels: "Active at all levels", opt_out: "Opted out",
};

function name(r: Row): string {
  const n = [r.first_name ?? r.rep_first_name, r.last_name ?? r.rep_last_name].filter(Boolean).join(" ");
  return oneLine(String(n || r.full_name || "Submission"));
}
function oneLine(s: string): string {
  return s.replace(/[\r\n]+/g, " ").slice(0, 150);
}
function esc(v: unknown): string {
  return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function label(k: string): string {
  if (LABELS[k]) return LABELS[k];
  const s = k.replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function isEmpty(v: unknown): boolean {
  return v === null || v === undefined || v === "" || (Array.isArray(v) && v.length === 0) ||
    (typeof v === "object" && !Array.isArray(v) && Object.keys(v as object).length === 0);
}
function money(k: string, v: unknown): string {
  if (/amount|cost|total|price/i.test(k) && v !== "" && !isNaN(Number(v))) return "$" + Number(v).toFixed(2);
  return String(v);
}
function cell(k: string, v: unknown): string {
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (Array.isArray(v)) {
    if (v.length && typeof v[0] === "object" && v[0] !== null) return table(v as Row[]);
    return v.map((x) => `<span style="display:inline-block;background:#f0e8e0;color:#70110c;font-size:12px;padding:2px 9px;border-radius:10px;margin:0 4px 4px 0;">${esc(x)}</span>`).join("");
  }
  if (v && typeof v === "object") {
    return Object.entries(v as Row).filter(([, x]) => !isEmpty(x))
      .map(([a, x]) => `${esc(label(a))}: ${esc(typeof x === "object" ? JSON.stringify(x) : x)}`).join("<br>");
  }
  const s = esc(money(k, v));
  if (/^https?:\/\//i.test(String(v))) return `<a href="${s}" style="color:#70110c;">${s}</a>`;
  return s.replace(/\n/g, "<br>");
}
function table(items: Row[]): string {
  const keys = [...new Set(items.flatMap((i) => Object.keys(i ?? {})))];
  const th = keys.map((k) => `<th style="padding:7px 9px;text-align:left;font-size:10px;letter-spacing:1px;text-transform:uppercase;color:#70110c;background:#f8f4f0;">${esc(label(k))}</th>`).join("");
  const rows = items.map((i) => "<tr>" + keys.map((k) => `<td style="padding:7px 9px;border-top:1px solid #f0e8e0;font-size:13px;">${esc(money(k, (i ?? {})[k] ?? ""))}</td>`).join("") + "</tr>").join("");
  return `<table cellpadding="0" cellspacing="0" style="border:1px solid #f0e8e0;border-collapse:collapse;width:100%;"><tr>${th}</tr>${rows}</table>`;
}

function buildHtml(form: Form, r: Row): string {
  const ref = `${form.ref}-${String(r.id).slice(0, 8)}`;
  const rows = Object.entries(r).filter(([k, v]) => !SKIP.has(k) && !isEmpty(v))
    .map(([k, v]) => `<tr><td style="padding:9px 12px;border-bottom:1px solid #f0e8e0;width:34%;vertical-align:top;font-size:11px;letter-spacing:.5px;text-transform:uppercase;color:#888;">${esc(label(k))}</td><td style="padding:9px 12px;border-bottom:1px solid #f0e8e0;font-size:14px;color:#1a1a1a;line-height:1.5;">${cell(k, v)}</td></tr>`)
    .join("");
  const when = r.created_at ? new Date(String(r.created_at)).toLocaleString("en-US", { timeZone: "America/Chicago", dateStyle: "medium", timeStyle: "short" }) : "";
  const adminLink = form.admin
    ? `Review it in the portal: <a href="https://dlakappa.org${form.admin}" style="color:#70110c;">dlakappa.org${form.admin}</a>`
    : `Reply to this email to contact the person who submitted it.`;
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f5f0eb;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f0eb;padding:28px 12px;"><tr><td align="center">
<table width="620" cellpadding="0" cellspacing="0" style="max-width:620px;background:#ffffff;border-radius:8px;overflow:hidden;">
<tr><td style="background:#70110c;padding:24px 28px;text-align:center;">
  <div style="color:#d4aa35;font-size:11px;letter-spacing:3px;text-transform:uppercase;font-weight:700;font-family:Georgia,serif;">Denton-Lewisville (TX) Alumni Chapter</div>
  <div style="color:#fbf8f2;font-size:21px;font-weight:700;font-family:Georgia,serif;margin-top:6px;">${esc(form.title)}</div>
  <div style="color:rgba(251,248,242,.7);font-size:12px;margin-top:6px;">Kappa Alpha Psi Fraternity, Inc. · ${esc(ref)}${when ? " · " + esc(when) : ""}</div>
</td></tr>
<tr><td style="padding:20px 24px;"><table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">${rows}</table></td></tr>
<tr><td style="padding:0 24px 24px;"><div style="background:#f8f4f0;border-left:3px solid #d4aa35;padding:12px 14px;font-size:12px;color:#5d4f49;line-height:1.6;">
  Submitted through the DLA member portal. ${adminLink}
</div></td></tr>
</table></td></tr></table></body></html>`;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  let body: Row;
  try { body = await req.json(); } catch { return json({ error: "bad json" }, 400); }

  const tableName = String(body.table ?? "");
  const id = String(body.id ?? (body.record as Row | undefined)?.id ?? "");
  const form = FORMS[tableName];
  if (!form) return json({ error: "unknown form" }, 400);
  if (!/^[0-9a-fA-F-]{1,40}$/.test(id)) return json({ error: "bad id" }, 400);
  if (!RESEND_API_KEY || !SERVICE_KEY) return json({ error: "server not configured" }, 500);

  // Re-read the row so only real, just-submitted data is emailed.
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${tableName}?id=eq.${encodeURIComponent(id)}&select=*`, {
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
  });
  if (!res.ok) return json({ error: "lookup failed", status: res.status }, 502);
  const rows = await res.json();
  const r: Row | undefined = rows?.[0];
  if (!r) return json({ error: "not found" }, 404);
  const age = Date.now() - new Date(String(r.created_at ?? 0)).getTime();
  if (!(age >= -60000 && age <= MAX_AGE_MS)) return json({ error: "too old to notify" }, 409);

  const replyTo = EMAIL_FIELDS.map((f) => String(r[f] ?? "").trim()).find((e) => EMAIL_RE.test(e));
  const send = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: `${form.sender} <${FROM_ADDRESS}>`,
      to: form.to,
      reply_to: replyTo,
      subject: oneLine(`${form.subject(r)} (${form.ref}-${String(r.id).slice(0, 8)})`),
      html: buildHtml(form, r),
    }),
  });
  const out = await send.json().catch(() => ({}));
  if (!send.ok) {
    console.error("form-notify resend error", tableName, id, send.status, JSON.stringify(out));
    return json({ ok: false, error: out }, 502);
  }
  console.log("form-notify sent", tableName, id, (out as Row).id);
  return json({ ok: true, id: (out as Row).id });
});
