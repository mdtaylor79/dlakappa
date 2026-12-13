// Supabase Edge Function — committee-report-email
// Called by /portal/committee-report-builder.html (and the admin tracker's "Resend")
// with { report_id }. Sends the committee report via Resend with the slide and
// every report attachment actually attached, CC'ing the reporter's copy address.
//
// Secrets: RESEND_API_KEY (already set for the other portal emails).
// SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.

import { createClient } from "npm:@supabase/supabase-js@2";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

// Must be on a domain verified in Resend (same domain as the incident report email).
const FROM_ADDRESS = "DLA Committee Reports <committee-reports@dlakappa.org>";
const BUCKET = "committee-reports";

// The only addresses a report can be sent to. Keep in step with
// /assets/js/committee-reports.js (RECIPIENTS).
const ALLOWED_RECIPIENTS = [
  "committee_reports@dlakappa.org",
  "vicepolemarch@dlakappa.org",
  "operations@dlakappa.org",
  "kor@dlakappa.org",
];

const MAX_EMAIL_BYTES = 30 * 1024 * 1024; // Resend caps a message at 40 MB after encoding
const EMAIL_RE = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;

// Base64 without a dependency (chunked so large files don't overflow the call stack)
function encodeBase64(bytes: Uint8Array): string {
  let bin = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(bin);
}

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

function esc(s: unknown) {
  return String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function bullets(text: string) {
  const items = String(text || "").split("\n").map((s) => s.trim()).filter(Boolean);
  if (!items.length) return `<div style="color:#999;font-size:13px;">Nothing entered</div>`;
  return `<ul style="margin:0;padding-left:18px;">${
    items.map((i) => `<li style="font-size:14px;color:#1a1a1a;line-height:1.6;margin-bottom:4px;">${esc(i)}</li>`).join("")
  }</ul>`;
}

function box(label: string, text: string) {
  return `<td width="50%" valign="top" style="padding:6px;">
    <div style="border:1px solid #ddd;border-radius:4px;padding:12px 14px;min-height:110px;">
      <div style="font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#70110c;margin-bottom:8px;font-family:Georgia,serif;">${label}</div>
      ${bullets(text)}
    </div></td>`;
}

function fmtDate(d: string) {
  const dt = new Date(d + "T12:00:00Z");
  return isNaN(dt.getTime()) ? d : dt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

function buildHtml(r: Record<string, any>, files: { name: string; size: number }[]) {
  const fileList = files.length
    ? `<ul style="margin:6px 0 0;padding-left:18px;">${files.map((f) =>
        `<li style="font-size:13px;color:#333;">${esc(f.name)} <span style="color:#999;">(${Math.max(1, Math.round(f.size / 1024))} KB)</span></li>`).join("")}</ul>`
    : `<div style="font-size:13px;color:#999;">None</div>`;
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f5f0eb;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f0eb;padding:32px 16px;"><tr><td align="center">
<table width="640" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:8px;overflow:hidden;">
  <tr><td style="background:#70110c;background:linear-gradient(135deg,#70110c,#2a0604);padding:26px 32px;text-align:center;">
    <div style="color:#c69a3f;font-size:11px;letter-spacing:3px;text-transform:uppercase;font-weight:700;font-family:Georgia,serif;margin-bottom:6px;">Denton-Lewisville (TX) Alumni Chapter</div>
    <div style="color:#f2ebd7;font-size:22px;font-weight:700;font-family:Georgia,serif;">${esc(r.committee)} Committee Report</div>
    <div style="color:rgba(242,235,215,.7);font-size:12px;margin-top:6px;">Chapter meeting &mdash; ${esc(fmtDate(r.meeting_date))}</div>
  </td></tr>
  <tr><td style="padding:22px 26px 4px;">
    <div style="font-size:13px;color:#555;">Submitted by <strong>${esc(r.reporter_name || "a chapter member")}</strong>${r.reporter_email ? ` (${esc(r.reporter_email)})` : ""}</div>
  </td></tr>
  <tr><td style="padding:10px 20px;">
    <table width="100%" cellpadding="0" cellspacing="0">
      <tr>${box("Committee Actions", r.actions)}${box("Celebrations", r.celebrations)}</tr>
      <tr>${box("Ask of the Members", r.asks)}${box("30 &ndash; 60 &ndash; 90 Days", r.days)}</tr>
    </table>
  </td></tr>
  <tr><td style="padding:8px 26px 0;">
    <div style="font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#70110c;font-family:Georgia,serif;">Attached files</div>
    ${fileList}
  </td></tr>
  <tr><td style="padding:22px 26px 28px;">
    <div style="background:#f8f4f0;border-left:3px solid #c69a3f;border-radius:4px;padding:12px 14px;font-size:12px;color:#6a5a50;line-height:1.7;">
      Submitted through the DLA Committee Report Builder. The Keeper of Records can review every submission and build the chapter deck at
      <a href="https://dlakappa.org/portal/admin-committee-reports.html" style="color:#70110c;">dlakappa.org/portal/admin-committee-reports.html</a>.
    </div>
  </td></tr>
</table></td></tr></table></body></html>`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
  let reportId = "";
  let ownedId = ""; // set only once the caller has proven access to the report

  try {
    if (!RESEND_API_KEY) throw new Error("RESEND_API_KEY secret is not configured");

    // Act as the caller so row-level security decides which report they may send.
    const authHeader = req.headers.get("Authorization") ?? "";
    const asUser = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    });
    const { data: { user }, error: userErr } = await asUser.auth.getUser();
    if (userErr || !user) return json({ error: "Sign in to send a report." }, 401);

    const body = await req.json().catch(() => ({}));
    reportId = String(body.report_id || "");
    if (!reportId) return json({ error: "report_id is required" }, 400);

    const { data: r, error: rErr } = await asUser
      .from("committee_reports").select("*").eq("id", reportId).maybeSingle();
    if (rErr) throw rErr;
    if (!r) return json({ error: "Report not found, or you don't have access to it." }, 404);
    ownedId = r.id;

    const to = (r.recipients as string[] || []).filter((e) => ALLOWED_RECIPIENTS.includes(e));
    if (!to.length) return json({ error: "Choose at least one chapter recipient." }, 400);
    const cc = r.cc_email && EMAIL_RE.test(r.cc_email) && !to.includes(r.cc_email) ? [r.cc_email] : [];

    // Every file must sit in this report's own folder.
    const prefix = `${r.reporter_id}/${r.id}/`;
    const wanted: { name: string; path: string; size: number }[] = [];
    if (r.slide_path) {
      wanted.push({ name: r.slide_path.split("/").pop(), path: r.slide_path, size: 0 });
    }
    for (const a of (r.attachments as any[] || [])) {
      if (a && a.path) wanted.push({ name: String(a.name || a.path.split("/").pop()), path: String(a.path), size: Number(a.size) || 0 });
    }

    const attachments: { filename: string; content: string }[] = [];
    const listed: { name: string; size: number }[] = [];
    let total = 0;
    for (const f of wanted) {
      if (!f.path.startsWith(prefix)) throw new Error(`File outside this report's folder: ${f.name}`);
      const { data: blob, error: dErr } = await admin.storage.from(BUCKET).download(f.path);
      if (dErr || !blob) throw new Error(`Could not read ${f.name} from storage`);
      const bytes = new Uint8Array(await blob.arrayBuffer());
      total += bytes.length;
      if (total > MAX_EMAIL_BYTES) throw new Error("Files are too large to email together (30 MB limit).");
      attachments.push({ filename: f.name, content: encodeBase64(bytes) });
      listed.push({ name: f.name, size: bytes.length });
    }

    const subject = `Committee Report — ${r.committee} (${fmtDate(r.meeting_date)})`;
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM_ADDRESS,
        to,
        cc,
        reply_to: r.reporter_email && EMAIL_RE.test(r.reporter_email) ? r.reporter_email : undefined,
        subject,
        html: buildHtml(r, listed),
        attachments,
      }),
    });
    const resend = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`Resend: ${resend?.message || res.status}`);

    await admin.from("committee_reports")
      .update({ email_status: "sent", email_error: null }).eq("id", reportId);

    return json({ ok: true, id: resend?.id, to, cc, files: listed.length });
  } catch (err) {
    const msg = (err as Error)?.message || String(err);
    console.error("committee-report-email:", msg);
    if (ownedId) {
      await admin.from("committee_reports")
        .update({ email_status: "failed", email_error: msg.slice(0, 500) }).eq("id", ownedId);
    }
    return json({ error: msg }, 500);
  }
});
