/* DLA site analytics: records page views, time on page, scroll depth and clicks in the chapter's
   own Supabase database (Portal > Admin > Site Analytics). Signed-in members are recorded as members.
   Also loads Google Analytics / Microsoft Clarity when their IDs are set in Admin. */
(function () {
  if (window.__dlaTrack) return; window.__dlaTrack = true;
  var ua = navigator.userAgent || '';
  if (navigator.webdriver && !localStorage.getItem('dla-track-test')) return;
  if (/bot|crawl|spider|slurp|preview|lighthouse|headless/i.test(ua) && !localStorage.getItem('dla-track-test')) return;
  var host = location.hostname;
  if (!/(^|\.)dlakappa\.org$/.test(host) && !localStorage.getItem('dla-track-test')) return;

  var SB = 'https://eithccduveikejdhvnmq.supabase.co', KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVpdGhjY2R1dmVpa2VqZGh2bm1xIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQyODU4MDYsImV4cCI6MjA5OTg2MTgwNn0.fuqE-f5TjxvN1xuxfJqstnlvVF22VdKkwRLdsGMQcoQ';
  function rid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
  }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }
  function cut(s, n) { s = s == null ? null : String(s); return s && s.length > n ? s.slice(0, n) : s; }

  var vid = ls('dla-vid'), isNew = false;
  if (!vid) { vid = rid(); isNew = true; ls('dla-vid', vid); }
  var sid = ss('dla-sid'), last = +(ss('dla-slast') || 0);
  if (!sid || Date.now() - last > 30 * 60 * 1000) { sid = rid(); ss('dla-sid', sid); }
  ss('dla-slast', String(Date.now()));

  var memberId = null, token = null, isMember = false;
  try {
    var raw = localStorage.getItem('sb-eithccduveikejdhvnmq-auth-token');
    var s = raw ? JSON.parse(raw) : null; s = s && s.currentSession ? s.currentSession : s;
    if (s && s.user && s.user.id) {
      isMember = true;
      if (s.access_token && s.expires_at && s.expires_at * 1000 > Date.now() + 30000) { memberId = s.user.id; token = s.access_token; }
    }
  } catch (e) {}
  if (!isMember && ls('dla-known-member')) isMember = true;
  if (memberId) ls('dla-known-member', '1');

  var q = new URLSearchParams(location.search);
  var ref = document.referrer || '', refHost = '';
  try { refHost = ref ? new URL(ref).hostname.replace(/^www\./, '') : ''; } catch (e) {}
  function source() {
    var u = q.get('utm_source') || q.get('src') || q.get('ref');
    if (u) return cut(u.toLowerCase(), 80);
    if (!refHost) return 'Direct';
    if (/(^|\.)dlakappa\.org$/.test(refHost)) return 'Internal';
    var map = [[/google\./, 'Google'], [/bing\./, 'Bing'], [/duckduckgo/, 'DuckDuckGo'], [/yahoo\./, 'Yahoo'],
      [/facebook\.|fb\.|messenger/, 'Facebook'], [/instagram/, 'Instagram'], [/t\.co$|twitter|x\.com/, 'X'], [/tiktok/, 'TikTok'],
      [/linkedin|lnkd/, 'LinkedIn'], [/youtube|youtu\.be/, 'YouTube'], [/eventbrite/, 'Eventbrite'], [/flipsideapps/, 'Chapter app'], [/mail\.|outlook|gmail/, 'Email']];
    for (var i = 0; i < map.length; i++) if (map[i][0].test(refHost)) return map[i][1];
    return refHost;
  }
  var device = /iPad|Tablet/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'Tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'Phone' : 'Computer';
  var browser = /Edg\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Chrome\//.test(ua) && !/Chromium/.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Other';
  var os = /Windows/.test(ua) ? 'Windows' : /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Mac OS X/.test(ua) ? 'macOS' : /Android/.test(ua) ? 'Android' : /CrOS/.test(ua) ? 'ChromeOS' : /Linux/.test(ua) ? 'Linux' : 'Other';
  var path = location.pathname.replace(/\/index\.html$/, '/') || '/';

  function headers(auth) {
    return { apikey: KEY, Authorization: 'Bearer ' + (auth && token ? token : KEY), 'Content-Type': 'application/json', Prefer: 'return=minimal' };
  }
  function post(table, body, cb) {
    var auth = !!body.member_id;
    fetch(SB + '/rest/v1/' + table, { method: 'POST', headers: headers(auth), body: JSON.stringify(body), keepalive: true })
      .then(function (r) {
        if (!r.ok && auth) { body.member_id = null; token = null; memberId = null; return fetch(SB + '/rest/v1/' + table, { method: 'POST', headers: headers(false), body: JSON.stringify(body), keepalive: true }); }
        return r;
      }).then(function (r) { if (cb) cb(r && r.ok); }).catch(function () {});
  }

  var viewId = rid(), ping = rid().replace(/-/g, ''), viewSaved = false;
  post('site_page_views', {
    id: viewId, ping_token: ping, visitor_id: vid, session_id: sid, member_id: memberId, is_member: isMember,
    is_portal: /^\/portal\//.test(path), path: cut(path, 300), title: cut(document.title, 200), referrer: cut(ref.split('?')[0], 500),
    source: source(), utm_source: cut(q.get('utm_source'), 100), utm_medium: cut(q.get('utm_medium'), 100), utm_campaign: cut(q.get('utm_campaign'), 100),
    device: device, browser: browser, os: os, screen_w: screen.width || null, lang: cut(navigator.language, 20),
    tz: cut((Intl.DateTimeFormat().resolvedOptions() || {}).timeZone, 60), is_new_visitor: isNew
  }, function (ok) { viewSaved = ok; });

  /* time on page (visible time only) and scroll depth */
  var visibleMs = 0, visSince = document.visibilityState === 'visible' ? Date.now() : 0, maxScroll = 0, lastSent = '';
  function scrollPct() {
    var b = document.body, d = document.documentElement;
    var top = Math.max(b.scrollTop, d.scrollTop, window.scrollY || 0);
    var h = Math.max(b.scrollHeight, d.scrollHeight), vh = window.innerHeight || d.clientHeight;
    return h <= vh ? 100 : Math.min(100, Math.round((top + vh) / h * 100));
  }
  function onScroll() { var p = scrollPct(); if (p > maxScroll) maxScroll = p; }
  document.addEventListener('scroll', onScroll, { passive: true, capture: true });
  setTimeout(onScroll, 800);
  function seconds() { return Math.round((visibleMs + (visSince ? Date.now() - visSince : 0)) / 1000); }
  function sendPing() {
    if (!viewSaved) return;
    var sig = seconds() + ':' + maxScroll; if (sig === lastSent) return; lastSent = sig;
    fetch(SB + '/rest/v1/rpc/track_ping', { method: 'POST', headers: headers(false), body: JSON.stringify({ p_id: viewId, p_token: ping, p_duration: seconds(), p_scroll: maxScroll }), keepalive: true }).catch(function () {});
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') { visSince = Date.now(); }
    else { if (visSince) { visibleMs += Date.now() - visSince; visSince = 0; } sendPing(); }
  });
  window.addEventListener('pagehide', function () { if (visSince) { visibleMs += Date.now() - visSince; visSince = Date.now(); } sendPing(); });
  setInterval(function () { if (document.visibilityState === 'visible') { sendPing(); ss('dla-slast', String(Date.now())); } }, 15000);

  /* clicks and form submits */
  function track(name, label, target) {
    post('site_events', { view_id: viewSaved ? viewId : null, visitor_id: vid, session_id: sid, member_id: memberId, is_member: isMember,
      path: cut(path, 300), name: name, label: cut((label || '').replace(/\s+/g, ' ').trim(), 200), target: cut(target, 500) });
  }
  window.dlaTrack = track;
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('a,button,[data-track]') : null;
    if (!el) return;
    var label = el.getAttribute('data-track') || el.getAttribute('aria-label') || el.textContent || (el.querySelector('img') ? el.querySelector('img').alt : '') || '';
    if (el.tagName === 'A') {
      var href = el.getAttribute('href') || '';
      var kind = /^tel:/i.test(href) ? 'phone_call' : /^mailto:/i.test(href) ? 'email_click' : /\.(pdf|docx?|xlsx?|pptx?)($|\?)/i.test(href) ? 'download'
        : (el.hostname && el.hostname !== location.hostname && /^https?:/i.test(el.href)) ? 'outbound_click' : 'link_click';
      track(kind, label, el.href || href);
    } else {
      track('button_click', label, el.id || el.className && String(el.className).slice(0, 80));
    }
  }, true);
  document.addEventListener('submit', function (e) {
    var f = e.target; track('form_submit', f.id || f.getAttribute('name') || f.getAttribute('action') || 'form', f.getAttribute('action'));
  }, true);

  /* Google Analytics and Microsoft Clarity, if set up in Admin */
  fetch(SB + '/rest/v1/site_settings?select=key,value&key=in.(ga_measurement_id,clarity_project_id)', { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } })
    .then(function (r) { return r.ok ? r.json() : []; })
    .then(function (rows) {
      var cfg = {}; (rows || []).forEach(function (r) { cfg[r.key] = (r.value || '').trim(); });
      var aud = isMember ? 'member' : 'public';
      if (/^G-[A-Z0-9]{4,20}$/.test(cfg.ga_measurement_id || '')) {
        var g = document.createElement('script'); g.async = true; g.src = 'https://www.googletagmanager.com/gtag/js?id=' + cfg.ga_measurement_id; document.head.appendChild(g);
        window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
        gtag('js', new Date()); gtag('config', cfg.ga_measurement_id, { anonymize_ip: true }); gtag('set', 'user_properties', { audience: aud });
      }
      if (/^[a-z0-9]{6,20}$/i.test(cfg.clarity_project_id || '')) {
        (function (c, l, a, r, i) { c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); }; var t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i; var y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y); })(window, document, 'clarity', 'script', cfg.clarity_project_id);
        window.clarity('set', 'audience', aud);
      }
    }).catch(function () {});
})();
