/* ============================================================
   Committee reports — shared by
     /portal/committee-report-builder.html  (chairs)
     /portal/admin-committee-reports.html   (Keeper of Records)
   One place for the committee list, recipients and the slide
   layout, so a slide built by either page is identical.
   Requires PptxGenJS (window.PptxGenJS) for the slide helpers.
   ============================================================ */
(function (global) {
  "use strict";

  // Standing committees. A chair can still pick "Other" for an ad hoc committee.
  var COMMITTEES = [
    "Guide Right", "Kappa League", "Membership & Reclamation", "Scholarship",
    "Social Action", "Health & Wellness", "Media & Communications",
    "Fundraising & Development", "Finance & Budget", "Bylaws & Policy",
    "Founders Day", "Brotherhood & Social", "Achievement & Awards",
    "Strategic Planning", "Nominating", "Audit"
  ];

  // Keep in step with ALLOWED_RECIPIENTS in supabase/functions/committee-report-email.
  var RECIPIENTS = [
    { email: "committee_reports@dlakappa.org", label: "Chapter Records" },
    { email: "vicepolemarch@dlakappa.org",     label: "Vice Polemarch" },
    { email: "operations@dlakappa.org",        label: "Operations" },
    { email: "kor@dlakappa.org",               label: "Keeper of Records" }
  ];

  var BOXES = [
    { key: "actions",      label: "Committee Actions",  ul: "ul1" },
    { key: "celebrations", label: "Celebrations",       ul: "ul2" },
    { key: "asks",         label: "Ask of the Members", ul: "ul3" },
    { key: "days",         label: "30 – 60 – 90 Days", ul: "ul4" }
  ];
  var FILL = "Enter brief information here", DFILL = "Date – Enter the information here";
  var PLACEHOLDER = {
    actions: [FILL, FILL, FILL, FILL], celebrations: [FILL, FILL, FILL, FILL],
    asks: [FILL, FILL, FILL, FILL],    days: [DFILL, DFILL, DFILL, DFILL]
  };
  var MAX_LINES = 6;

  function lines(str) {
    return String(str || "").split("\n").map(function (s) { return s.trim(); }).filter(Boolean);
  }
  function slug(s) {
    return String(s || "committee").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "committee";
  }
  function titleText(st) {
    var t = (st.committee || "").trim() || "(Enter Committee Name)";
    return st.titleCase === "upper" ? t.toUpperCase() : t;
  }
  function resolveRecipients(v) {
    if (v === "ALL") return RECIPIENTS.map(function (r) { return r.email; });
    return v ? [v] : [];
  }
  function fillRecipientSelect(sel) {
    RECIPIENTS.forEach(function (r) {
      var o = document.createElement("option");
      o.value = r.email; o.textContent = r.label + " (" + r.email + ")";
      sel.appendChild(o);
    });
    var all = document.createElement("option");
    all.value = "ALL"; all.textContent = "ALL — send to every address above";
    sel.appendChild(all);
  }
  // Database row (snake_case) -> slide state (what addSlide reads)
  function fromRow(r) {
    return {
      committee: r.committee || "", chair: r.reporter_name || "", meeting: r.meeting_date || "",
      titleFont: r.title_font || "Poppins", titleCase: r.title_case || "as",
      actions: r.actions || "", celebrations: r.celebrations || "", asks: r.asks || "", days: r.days || "",
      attachments: (r.attachments || []).map(function (a) { return { name: a.name, size: a.size, type: a.type, path: a.path }; })
    };
  }

  /* ---------- PowerPoint ---------- */
  var PX = 96; // 1280x720 px maps to 13.333x7.5 in
  function inches(px) { return px / PX; }
  function pt(px) { return Math.round(px * 0.75 * 10) / 10; }

  // imgs: { icons: dataURL, logo: dataURL }
  function addSlide(pptx, st, imgs) {
    var s = pptx.addSlide();
    s.background = { color: "FFFFFF" };
    s.addText(titleText(st), {
      x: inches(22), y: inches(34), w: inches(1236), h: inches(56),
      fontFace: st.titleFont || "Poppins", fontSize: pt(44), bold: true,
      color: "000000", align: "center", valign: "middle", fit: "shrink"
    });
    s.addShape(pptx.ShapeType.rect, { x: inches(22), y: inches(98), w: inches(1236), h: inches(2), fill: { color: "70110C" }, line: { width: 0 } });
    s.addShape(pptx.ShapeType.rect, { x: inches(22), y: inches(657), w: inches(1236), h: inches(2), fill: { color: "70110C" }, line: { width: 0 } });

    var geo = [{ x: 22, y: 114 }, { x: 649, y: 114 }, { x: 22, y: 388 }, { x: 649, y: 388 }];
    BOXES.forEach(function (b, i) {
      var g = geo[i], got = lines(st[b.key]), empty = got.length === 0;
      var items = empty ? PLACEHOLDER[b.key] : got;
      var n = items.length;
      var body = n <= 4 ? 21 : (n === 5 ? 19 : 17);
      s.addShape(pptx.ShapeType.rect, {
        x: inches(g.x), y: inches(g.y), w: inches(609), h: inches(262),
        fill: { color: "FFFFFF" }, line: { color: "000000", width: 1 }
      });
      s.addText(b.label, {
        x: inches(g.x), y: inches(g.y + 8), w: inches(609), h: inches(30),
        fontFace: "Arial", fontSize: pt(22), bold: true, color: "000000", align: "center"
      });
      s.addText(items.map(function (t, idx) {
        return { text: t, options: { bullet: true, breakLine: idx < n - 1 } };
      }), {
        x: inches(g.x + 14), y: inches(g.y + 44), w: inches(581), h: inches(206),
        fontFace: "Arial", fontSize: pt(body), color: empty ? "9A9A9A" : "000000",
        align: "left", valign: "top", lineSpacingMultiple: 1.35, fit: "shrink"
      });
    });
    footer(s, imgs);
    return s;
  }

  function footer(s, imgs) {
    if (imgs && imgs.icons) s.addImage({ data: imgs.icons, x: inches(22), y: inches(667), h: inches(47), w: inches(140) });
    s.addText("www.dlakappa.org", {
      x: inches(190), y: inches(676), w: inches(900), h: inches(30),
      fontFace: "Arial", fontSize: pt(21), bold: true, color: "000000", align: "center", valign: "middle"
    });
    if (imgs && imgs.logo) s.addImage({ data: imgs.logo, x: inches(1198), y: inches(660), h: inches(62), w: inches(59.6) });
  }

  // A closing slide listing which reports carry attachments (only when any do).
  function addAttachmentIndexSlide(pptx, reports, imgs) {
    var withAtt = reports.filter(function (r) { return (r.attachments || []).length; });
    if (!withAtt.length) return null;
    var s = pptx.addSlide();
    s.background = { color: "FFFFFF" };
    s.addText("Report Attachments", {
      x: inches(22), y: inches(34), w: inches(1236), h: inches(56),
      fontFace: "Poppins", fontSize: pt(44), bold: true, color: "000000", align: "center", valign: "middle"
    });
    s.addShape(pptx.ShapeType.rect, { x: inches(22), y: inches(98), w: inches(1236), h: inches(2), fill: { color: "70110C" }, line: { width: 0 } });
    s.addShape(pptx.ShapeType.rect, { x: inches(22), y: inches(657), w: inches(1236), h: inches(2), fill: { color: "70110C" }, line: { width: 0 } });
    var runs = [];
    withAtt.forEach(function (r, i) {
      runs.push({ text: (r.committee || "Untitled committee"), options: { bold: true, fontSize: pt(22), breakLine: true, paraSpaceBefore: i ? 10 : 0 } });
      r.attachments.forEach(function (a) {
        runs.push({ text: a.name, options: { bullet: { indent: 18 }, fontSize: pt(18), breakLine: true } });
      });
    });
    s.addText(runs, {
      x: inches(60), y: inches(124), w: inches(1160), h: inches(516),
      fontFace: "Arial", color: "000000", valign: "top", fit: "shrink"
    });
    footer(s, imgs);
    return s;
  }

  // Resolves to a Blob of the .pptx. opts.attachmentIndex adds the closing slide.
  function buildDeckBlob(reports, imgs, opts) {
    if (typeof global.PptxGenJS === "undefined") return Promise.reject(new Error("PptxGenJS not loaded"));
    var pptx = new global.PptxGenJS();
    pptx.defineLayout({ name: "DLA16x9", width: 13.333, height: 7.5 });
    pptx.layout = "DLA16x9";
    pptx.author = "Denton-Lewisville (TX) Alumni Chapter";
    pptx.company = "Kappa Alpha Psi Fraternity, Inc.";
    pptx.title = "Committee Reports";
    reports.forEach(function (r) { addSlide(pptx, r, imgs); });
    if (opts && opts.attachmentIndex) addAttachmentIndexSlide(pptx, reports, imgs);
    return pptx.write({ outputType: "blob" });
  }

  // Fetch the footer artwork from the portal's assets (admin page; the builder inlines it).
  function loadImages(base) {
    base = base || "/portal/assets/";
    function toData(url) {
      return fetch(url).then(function (r) { if (!r.ok) throw new Error(url); return r.blob(); })
        .then(function (b) {
          return new Promise(function (res, rej) {
            var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = rej; fr.readAsDataURL(b);
          });
        }).catch(function () { return null; });
    }
    return Promise.all([toData(base + "social-icons.png"), toData(base + "dla-logo-small.png")])
      .then(function (r) { return { icons: r[0], logo: r[1] }; });
  }

  global.DLAReports = {
    COMMITTEES: COMMITTEES, RECIPIENTS: RECIPIENTS, BOXES: BOXES, PLACEHOLDER: PLACEHOLDER, MAX_LINES: MAX_LINES,
    BUCKET: "committee-reports", EMAIL_FUNCTION: "committee-report-email",
    lines: lines, slug: slug, titleText: titleText, fromRow: fromRow,
    resolveRecipients: resolveRecipients, fillRecipientSelect: fillRecipientSelect,
    addSlide: addSlide, addAttachmentIndexSlide: addAttachmentIndexSlide,
    buildDeckBlob: buildDeckBlob, loadImages: loadImages
  };
})(window);
