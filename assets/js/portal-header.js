/* ============================================================
   DLA portal header — one file for every portal page.
   Edit this file to change the header on all pages at once.

   Use: put this as the FIRST thing inside <body>:

     <script src="/assets/js/portal-header.js" data-page="Flyer Request"></script>

   Optional attributes:
     data-page    Page name shown at the end of the breadcrumb (default: the page <title>)
     data-crumbs  Extra breadcrumb steps before the page, "Label|/url;Label|/url"
                  e.g. data-crumbs="Admin|/portal/admin.html"
     data-back    Where the Portal button goes (default /portal/dashboard.html)
     data-width   Content width in px, to line up with the page (default 1100)

   It also adds the chapter favicon if the page doesn't have one.
   ============================================================ */
(function () {
  "use strict";
  var me = document.currentScript;
  if (!me) return;
  var d = me.dataset || {};

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // ── Favicon (only if the page lacks one) ──
  if (!document.querySelector('link[rel~="icon"]')) {
    var ic = document.createElement("link");
    ic.rel = "icon"; ic.type = "image/png"; ic.href = "/favicon.png";
    document.head.appendChild(ic);
  }

  // ── Header font (Cinzel), once ──
  if (!document.querySelector('link[data-dlaph-font]')) {
    var f = document.createElement("link");
    f.rel = "stylesheet"; f.setAttribute("data-dlaph-font", "");
    f.href = "https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&display=swap";
    document.head.appendChild(f);
  }

  // ── Styles: every class starts with dlaph- so page CSS can't clash ──
  var width = parseInt(d.width, 10) || 1100;
  if (!document.getElementById("dlaph-style")) {
    var st = document.createElement("style");
    st.id = "dlaph-style";
    st.textContent =
      ".dlaph{--dlaph-w:" + width + "px;font-family:'Source Sans 3','Segoe UI',Arial,sans-serif;line-height:1.4;}" +
      ".dlaph *{box-sizing:border-box;}" +
      ".dlaph-band{background:linear-gradient(135deg,#70110c 0%,#2a0604 100%);color:#f2ebd7;padding:0 24px;box-shadow:0 3px 16px rgba(0,0,0,.35);}" +
      ".dlaph-inner{max-width:var(--dlaph-w);margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;}" +
      ".dlaph-band .dlaph-inner{padding:16px 0;}" +
      ".dlaph-brand{display:flex;align-items:center;gap:14px;text-decoration:none;color:inherit;min-width:0;}" +
      ".dlaph-brand img{width:46px;height:auto;flex-shrink:0;}" +
      ".dlaph-chapter{font-family:Cinzel,Georgia,serif;font-weight:700;font-size:17px;letter-spacing:.05em;text-transform:uppercase;color:#c69a3f;margin:0;line-height:1.2;}" +
      ".dlaph-frat{font-size:12.5px;color:rgba(242,235,215,.75);margin:3px 0 0;letter-spacing:.03em;}" +
      ".dlaph-motto{font-style:italic;font-size:11.5px;color:#c69a3f;opacity:.9;margin:4px 0 0;}" +
      ".dlaph-portal{display:inline-flex;align-items:center;gap:6px;flex-shrink:0;padding:7px 14px;border:1px solid rgba(198,154,63,.55);border-radius:3px;" +
        "color:#c69a3f;text-decoration:none;font-family:Cinzel,Georgia,serif;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;transition:background .15s;}" +
      ".dlaph-portal:hover{background:rgba(255,255,255,.08);}" +
      ".dlaph-portal:focus-visible{outline:2px solid #c69a3f;outline-offset:2px;}" +
      ".dlaph-crumbs{background:#2a0604;padding:0 24px;font-size:12.5px;color:rgba(242,235,215,.65);}" +
      ".dlaph-crumbs .dlaph-inner{padding:7px 0;justify-content:flex-start;gap:6px;}" +
      ".dlaph-crumbs a{color:#c69a3f;text-decoration:none;}" +
      ".dlaph-crumbs a:hover{text-decoration:underline;}" +
      ".dlaph-crumbs .dlaph-sep{opacity:.5;}" +
      ".dlaph-crumbs [aria-current]{color:#f2ebd7;}" +
      "@media (max-width:560px){.dlaph-band,.dlaph-crumbs{padding:0 14px;}.dlaph-chapter{font-size:14px;}.dlaph-brand img{width:38px;}.dlaph-motto{display:none;}}" +
      "@media print{.dlaph{display:none;}}";
    document.head.appendChild(st);
  }

  // ── Breadcrumb ──
  var page = d.page || (document.title || "").split(/\s[—|–-]\s/)[0].trim() || "Page";
  var crumbs = [{ label: "Home", url: "/" }, { label: "Portal", url: "/portal/dashboard.html" }];
  (d.crumbs || "").split(";").forEach(function (c) {
    var p = c.split("|");
    if (p[0] && p[0].trim()) crumbs.push({ label: p[0].trim(), url: (p[1] || "").trim() });
  });
  var trail = crumbs.map(function (c) {
    return (c.url ? '<a href="' + esc(c.url) + '">' + esc(c.label) + "</a>" : esc(c.label)) +
      '<span class="dlaph-sep" aria-hidden="true">›</span>';
  }).join("") + '<span aria-current="page">' + esc(page) + "</span>";

  var back = d.back || "/portal/dashboard.html";
  var html =
    '<div class="dlaph">' +
      '<header class="dlaph-band"><div class="dlaph-inner">' +
        '<a class="dlaph-brand" href="/" aria-label="Denton-Lewisville Alumni Chapter home page">' +
          '<img src="/portal/assets/dla-logo-small.png" alt="" width="46" height="48">' +
          '<span><p class="dlaph-chapter">Denton-Lewisville (TX) Alumni Chapter</p>' +
          '<p class="dlaph-frat">Kappa Alpha Psi Fraternity, Inc.</p>' +
          '<p class="dlaph-motto">&ldquo;Achievement in Every Field of Human Endeavor&rdquo;</p></span>' +
        "</a>" +
        '<a class="dlaph-portal" href="' + esc(back) + '"><span aria-hidden="true">&larr;</span> Portal</a>' +
      "</div></header>" +
      '<nav class="dlaph-crumbs" aria-label="Breadcrumb"><div class="dlaph-inner">' + trail + "</div></nav>" +
    "</div>";

  me.insertAdjacentHTML("beforebegin", html);
})();
