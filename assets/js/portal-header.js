/* ============================================================
   DLA portal header — one file for every portal page.
   Edit this file to change the header on all pages at once.
   Style: the light "topbar" header (white bar, chapter name,
   motto with a crimson rule, crimson Portal button, cream breadcrumb).

   Use: put this as the FIRST thing inside <body>:

     <script src="/assets/js/portal-header.js" data-page="Flyer Request"></script>

   Optional attributes:
     data-page    Page name shown at the end of the breadcrumb (default: the page <title>)
     data-crumbs  Extra breadcrumb steps before the page, "Label|/url;Label|/url"
                  e.g. data-crumbs="Admin|/portal/admin.html"
     data-back    Where the Portal button goes (default /portal/dashboard.html)
     data-signout Show a "Sign out" link (id="signOutBtn", inside .nav-links) for
                  pages whose own script signs the member out and adds admin links

   The chapter name links to the home page (dlakappa.org).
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

  // ── Header fonts, once ──
  if (!document.querySelector("link[data-dlaph-font]")) {
    var f = document.createElement("link");
    f.rel = "stylesheet"; f.setAttribute("data-dlaph-font", "");
    f.href = "https://fonts.googleapis.com/css2?family=Oswald:wght@500&family=Poppins:wght@700&family=Source+Sans+3:wght@400;600&display=swap";
    document.head.appendChild(f);
  }

  // ── Styles: every class starts with dlaph- so page CSS can't clash ──
  if (!document.getElementById("dlaph-style")) {
    var light = "--dlaph-crimson:#70110C;--dlaph-crimson-lift:#8E1912;--dlaph-gold:#D4AA35;--dlaph-gold-lift:#f0d060;" +
      "--dlaph-surface:#FFFFFF;--dlaph-surface-2:#FBF8F2;--dlaph-ink:#1E1613;--dlaph-ink-2:#5D4F49;--dlaph-rule:#DFD5C6;--dlaph-rule-soft:#EDE6DA;";
    var dark = "--dlaph-crimson:#D1584E;--dlaph-crimson-lift:#E8776C;--dlaph-gold:#E0BA55;--dlaph-gold-lift:#f0d060;" +
      "--dlaph-surface:#1F1815;--dlaph-surface-2:#261E1A;--dlaph-ink:#F4EDE3;--dlaph-ink-2:#B4A296;--dlaph-rule:#3B2E28;--dlaph-rule-soft:#2E2320;";
    var st = document.createElement("style");
    st.id = "dlaph-style";
    st.textContent =
      ".dlaph{" + light + "font-family:'Source Sans 3','Segoe UI',Helvetica,Arial,sans-serif;line-height:1.5;color:var(--dlaph-ink);}" +
      "@media (prefers-color-scheme:dark){:root:not([data-theme=\"light\"]) .dlaph{" + dark + "}}" +
      ":root[data-theme=\"dark\"] .dlaph{" + dark + "}" +
      ".dlaph *{box-sizing:border-box;}" +
      ".dlaph p,.dlaph h1{margin:0;}" +
      ".dlaph-top{border-bottom:1px solid var(--dlaph-rule);background:var(--dlaph-surface);padding:16px 24px 14px;" +
        "display:flex;flex-wrap:wrap;gap:16px 28px;align-items:flex-end;justify-content:space-between;}" +
      ".dlaph-brand{display:block;text-decoration:none;color:inherit;}" +
      ".dlaph-brand:hover .dlaph-title{color:var(--dlaph-crimson);}" +
      ".dlaph-title{font-family:Poppins,'Segoe UI',Arial,sans-serif;font-weight:700;font-size:18px;letter-spacing:-.01em;line-height:1.2;color:var(--dlaph-ink);transition:color .15s;}" +
      ".dlaph-sub{color:var(--dlaph-ink-2);font-size:13px;margin-top:2px !important;}" +
      ".dlaph-motto{font-family:Oswald,Arial,sans-serif;font-weight:500;text-transform:uppercase;letter-spacing:.18em;font-size:11px;" +
        "color:var(--dlaph-crimson);border-left:2px solid var(--dlaph-crimson);padding-left:10px;margin-top:4px !important;}" +
      ".dlaph-portal{display:inline-flex;align-items:center;gap:6px;padding:5px 14px 5px 10px;background:var(--dlaph-crimson);" +
        "border:1px solid transparent;color:var(--dlaph-gold);font-family:Oswald,Arial,sans-serif;font-size:11px;font-weight:500;" +
        "text-transform:uppercase;letter-spacing:.18em;text-decoration:none;border-radius:2px;transition:background .15s,color .15s;flex-shrink:0;}" +
      ".dlaph-portal:hover{background:var(--dlaph-crimson-lift);color:var(--dlaph-gold-lift);}" +
      ".dlaph-right{display:flex;align-items:center;gap:16px;flex-wrap:wrap;}" +
      ".dlaph-links{display:flex;align-items:center;gap:16px;flex-wrap:wrap;}" +
      ".dlaph .dlaph-links a,.dlaph .dlaph-links button{background:none;border:0;padding:0;cursor:pointer;font:600 13px/1.2 'Source Sans 3',Arial,sans-serif;text-transform:none;letter-spacing:normal;color:var(--dlaph-crimson);text-decoration:none;}" +
      ".dlaph .dlaph-links a:hover,.dlaph .dlaph-links button:hover{text-decoration:underline;}" +
      ".dlaph .dlaph-links .signout{color:var(--dlaph-ink-2);}" +
      ".dlaph .dlaph-links .signout:hover{color:var(--dlaph-crimson);}" +
      ".dlaph a:focus-visible{outline:2px solid var(--dlaph-crimson);outline-offset:2px;border-radius:2px;}" +
      ".dlaph-crumbs{padding:8px 24px;border-bottom:1px solid var(--dlaph-rule-soft);background:var(--dlaph-surface-2);" +
        "font-size:12px;color:var(--dlaph-ink-2);display:flex;align-items:center;gap:6px;flex-wrap:wrap;}" +
      ".dlaph-crumbs a{color:var(--dlaph-crimson);text-decoration:none;}" +
      ".dlaph-crumbs a:hover{text-decoration:underline;}" +
      ".dlaph-crumbs .dlaph-sep{opacity:.5;}" +
      "@media (max-width:480px){.dlaph-top,.dlaph-crumbs{padding-left:16px;padding-right:16px;}.dlaph-motto{letter-spacing:.12em;}}" +
      ".dlaph-skip{position:absolute;left:-9999px;top:8px;z-index:10000;background:#70110C;color:#fff;padding:10px 16px;border-radius:3px;font:600 14px/1 'Source Sans 3',Arial,sans-serif;text-decoration:none;}" +
      ".dlaph-skip:focus{left:8px;outline:2px solid #D4AA35;outline-offset:2px;}" +
      ":where(a,button,input,select,textarea,summary,[tabindex]):focus-visible{outline:2px solid #D4AA35;outline-offset:2px;}" +
      "@media print{.dlaph,.dlaph-skip{display:none;}}";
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
      '<header class="dlaph-top">' +
        '<a class="dlaph-brand" href="/" aria-label="Denton-Lewisville Alumni Chapter home page">' +
          '<p class="dlaph-title">Denton-Lewisville (TX) Alumni Chapter</p>' +
          '<p class="dlaph-sub">Kappa Alpha Psi Fraternity, Inc.</p>' +
          '<p class="dlaph-motto">Achievement in Every Field of Human Endeavor</p>' +
        "</a>" +
        '<div class="dlaph-right">' +
        (d.signout !== undefined ? '<div class="nav-links dlaph-links"><a href="#" class="signout" id="signOutBtn">Sign out</a></div>' : "") +
        '<a class="dlaph-portal" href="' + esc(back) + '">' +
          '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M9 11L5 7l4-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          "Portal</a>" +
        "</div>" +
      "</header>" +
      '<nav class="dlaph-crumbs" aria-label="Breadcrumb">' + trail + "</nav>" +
    "</div>";

  me.insertAdjacentHTML("beforebegin", html);

  // ── Skip link: jump past the header to the page content ──
  document.addEventListener("DOMContentLoaded", function () {
    var hdr = document.querySelector(".dlaph");
    if (!hdr || document.querySelector(".dlaph-skip")) return;
    var target = document.querySelector("main");
    if (!target) { var el = hdr.nextElementSibling; while (el && el.tagName === "SCRIPT") el = el.nextElementSibling; target = el; }
    if (!target) return;
    if (!target.id) target.id = "main-content";
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    var a = document.createElement("a");
    a.className = "dlaph-skip"; a.href = "#" + target.id; a.textContent = "Skip to main content";
    document.body.insertBefore(a, document.body.firstChild);
  });
})();

/* Site analytics (see /js/track.js) */
(function(){if(window.__dlaTrackLoaded)return;window.__dlaTrackLoaded=1;var s=document.createElement('script');s.src='/js/track.js';s.async=true;(document.head||document.documentElement).appendChild(s);})();
