// Supabase Edge Function: send-incident-report-email
// Called by /portal/incident-report.html after the report is saved.
// Emails the Polemarch, Vice Polemarch and KOR through Resend.
//
// Required secret: RESEND_API_KEY

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const RECIPIENTS = [
  "polemarch@dlakappa.org",
  "vicepolemarch@dlakappa.org",
  "kor@dlakappa.org",
];

// Must be an address on a domain verified in Resend.
const FROM_ADDRESS = "DLA Kappa Portal <incident-reports@dlakappa.org>";
const EMAIL_RE = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Everything a member typed is shown as text, never as HTML.
function esc(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function oneLine(v: unknown, max = 120): string {
  return String(v ?? "").replace(/[\r\n]+/g, " ").slice(0, max);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    if (!RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY secret is not configured");
    }

    const {
      reporterName,
      reporterEmail,
      reporterPhone,
      category,
      incidentDate,
      location,
      description,
      involvedMembers,
      signature,
      signedDate,
    } = await req.json();

    if (!category || !incidentDate || !location || !description || !signature) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const html = `
      <h2>New Incident Report Submitted</h2>
      <p><strong>Category:</strong> ${esc(category)}</p>
      <p><strong>Reported by:</strong> ${esc(reporterName || "Unknown member")}${reporterEmail ? ` (${esc(reporterEmail)})` : ""}</p>
      <p><strong>Reporter phone:</strong> ${esc(reporterPhone || "N/A")}</p>
      <p><strong>Incident date:</strong> ${esc(incidentDate)}</p>
      <p><strong>Location:</strong> ${esc(location)}</p>
      <p><strong>Members involved:</strong> ${esc(involvedMembers || "N/A")}</p>
      <p><strong>Description:</strong></p>
      <p>${esc(description).replace(/\n/g, "<br>")}</p>
      <hr>
      <p><strong>Certified by (signature):</strong> ${esc(signature)}</p>
      <p><strong>Date signed:</strong> ${esc(signedDate || "N/A")}</p>
      <hr>
      <p style="color:#666;font-size:12px;">
        Submitted via the DLA Kappa member portal incident report form.
        The full report is in the portal database (incident_reports).
      </p>
    `;

    const emailRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM_ADDRESS,
        to: RECIPIENTS,
        reply_to: reporterEmail && EMAIL_RE.test(String(reporterEmail)) ? String(reporterEmail) : undefined,
        subject: `New Incident Report [${oneLine(category, 60)}] - ${oneLine(incidentDate, 20)}`,
        html,
      }),
    });

    if (!emailRes.ok) {
      const errText = await emailRes.text();
      throw new Error(`Resend API error: ${errText}`);
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
