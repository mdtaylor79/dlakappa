/* Admin: Site Analytics. Sub-tab 1 reads the chapter's own tracking tables
   (site_page_views, site_events). Sub-tab 2 stores Google Analytics / Clarity IDs in site_settings. */
(function () {
  var root = document.getElementById('panel-analytics');
  if (!root || typeof dlaSupabase === 'undefined') return;
  var sb = dlaSupabase, $ = function (id) { return document.getElementById(id); };
  var TZ = 'America/Chicago', charts = {}, loaded = false, data = null, names = {};
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function num(n) { return (n || 0).toLocaleString(); }
  function dur(s) { s = Math.round(s || 0); if (s < 60) return s + 's'; var m = Math.floor(s / 60); if (m < 60) return m + 'm ' + (s % 60) + 's'; return Math.floor(m / 60) + 'h ' + (m % 60) + 'm'; }
  function pct(a, b) { return b ? Math.round(a / b * 100) + '%' : '0%'; }
  function when(iso) { return new Date(iso).toLocaleString('en-US', { timeZone: TZ, month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); }
  function dayKey(iso) { return new Date(iso).toLocaleDateString('en-CA', { timeZone: TZ }); }
  function parts(iso) { var d = new Date(new Date(iso).toLocaleString('en-US', { timeZone: TZ })); return { dow: d.getDay(), hr: d.getHours() }; }
  function count(list, fn) { var m = {}; list.forEach(function (x) { var k = fn(x); if (k == null || k === '') return; m[k] = (m[k] || 0) + 1; }); return m; }
  function top(m, n) { return Object.keys(m).map(function (k) { return [k, m[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, n || 10); }
  function table(head, rows, empty) {
    if (!rows.length) return '<p class="an-empty">' + (empty || 'No data yet for this period.') + '</p>';
    return '<div class="an-tw"><table class="an-t"><thead><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr' + (r.attrs || '') + '>' + r.cells.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }

  /* sub-tabs */
  root.querySelectorAll('.an-sub').forEach(function (b) {
    b.addEventListener('click', function () {
      root.querySelectorAll('.an-sub').forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
      root.querySelectorAll('.an-pane').forEach(function (p) { p.hidden = p.id !== b.getAttribute('data-pane'); });
      if (b.getAttribute('data-pane') === 'an-pane-ext') loadSettings();
    });
  });

  async function fetchAll(table, cols, since, until) {
    var out = [], from = 0, size = 1000;
    while (out.length < 60000) {
      var tcol = table === 'site_events' ? 'created_at' : 'started_at';
      var r = await sb.from(table).select(cols).gte(tcol, since).lt(tcol, until).order(tcol, { ascending: true }).range(from, from + size - 1);
      if (r.error) throw r.error;
      out = out.concat(r.data || []);
      if (!r.data || r.data.length < size) break;
      from += size;
    }
    return out;
  }
  function range() {
    var v = $('anRange').value, now = new Date(), since;
    if (v === 'today') { since = new Date(new Date().toLocaleDateString('en-CA', { timeZone: TZ }) + 'T00:00:00'); }
    else since = new Date(now.getTime() - (+v) * 864e5);
    return { since: since.toISOString(), until: new Date(now.getTime() + 60000).toISOString() };
  }
  async function load() {
    $('anStatus').textContent = 'Loading...';
    try {
      var rg = range();
      var res = await Promise.all([
        fetchAll('site_page_views', 'id,visitor_id,session_id,member_id,is_member,is_portal,path,title,referrer,source,utm_campaign,device,browser,os,screen_w,lang,tz,is_new_visitor,started_at,duration_s,max_scroll', rg.since, rg.until),
        fetchAll('site_events', 'id,view_id,visitor_id,session_id,member_id,is_member,path,name,label,target,created_at', rg.since, rg.until),
        sb.from('members').select('id,first_name,last_name')
      ]);
      names = {}; (res[2].data || []).forEach(function (m) { names[m.id] = ((m.first_name || '') + ' ' + (m.last_name || '')).trim() || 'Member'; });
      data = { views: res[0], events: res[1] };
      /* link anonymous visits from a browser to the brother who signed in on it */
      var vmap = {}; data.views.concat(data.events).forEach(function (x) { if (x.member_id) vmap[x.visitor_id] = x.member_id; });
      data.views.forEach(function (x) { x.who = x.member_id || vmap[x.visitor_id] || null; x.mem = x.is_member || !!x.who; });
      data.events.forEach(function (x) { x.who = x.member_id || vmap[x.visitor_id] || null; x.mem = x.is_member || !!x.who; });
      loaded = true; render();
      $('anStatus').textContent = 'Updated ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + ' \u00b7 ' + num(data.views.length) + ' page views, ' + num(data.events.length) + ' clicks';
    } catch (e) { $('anStatus').textContent = 'Could not load analytics: ' + (e.message || e); }
  }
  function filtered() {
    var aud = $('anAud').value, area = $('anArea').value;
    function ok(x) { return (aud === 'all' || (aud === 'member' ? x.mem : !x.mem)) && (area === 'all' || (area === 'portal' ? /^\/portal\//.test(x.path) : !/^\/portal\//.test(x.path))); }
    return { views: data.views.filter(ok), events: data.events.filter(ok) };
  }
  function chart(id, cfg) {
    if (!window.Chart) return; if (charts[id]) charts[id].destroy();
    var c = $(id); if (!c) return; charts[id] = new Chart(c, cfg);
  }
  function render() {
    if (!data) return;
    var f = filtered(), V = f.views, E = f.events;
    var visitors = {}, memberPeople = {}, publicVis = {}, sessions = {};
    V.forEach(function (v) {
      visitors[v.visitor_id] = 1; sessions[v.session_id] = sessions[v.session_id] || [];
      sessions[v.session_id].push(v);
      if (v.mem) memberPeople[v.who || ('v:' + v.visitor_id)] = 1; else publicVis[v.visitor_id] = 1;
    });
    var sKeys = Object.keys(sessions), bounces = 0, sessTime = 0;
    sKeys.forEach(function (k) { var s = sessions[k]; if (s.length === 1) bounces++; s.forEach(function (v) { sessTime += v.duration_s; }); });
    var timed = V.filter(function (v) { return v.duration_s > 0; });
    var avgTime = timed.length ? timed.reduce(function (a, v) { return a + v.duration_s; }, 0) / timed.length : 0;
    var newV = {}; V.forEach(function (v) { if (v.is_new_visitor) newV[v.visitor_id] = 1; });
    var kpis = [
      ['Visitors', num(Object.keys(visitors).length)], ['Brothers (members)', num(Object.keys(memberPeople).length)], ['Public visitors', num(Object.keys(publicVis).length)],
      ['Visits (sessions)', num(sKeys.length)], ['Page views', num(V.length)], ['Avg time on a page', dur(avgTime)],
      ['Avg visit length', dur(sKeys.length ? sessTime / sKeys.length : 0)], ['Pages per visit', sKeys.length ? (V.length / sKeys.length).toFixed(1) : '0'],
      ['Left after one page', pct(bounces, sKeys.length)], ['First-time visitors', pct(Object.keys(newV).length, Object.keys(visitors).length)], ['Clicks tracked', num(E.length)]
    ];
    $('anKpis').innerHTML = kpis.map(function (k) { return '<div class="an-kpi"><div class="an-kv">' + k[1] + '</div><div class="an-kl">' + k[0] + '</div></div>'; }).join('');

    /* daily chart */
    var days = {}, d0 = new Date(range().since), d1 = new Date();
    for (var d = new Date(d0); d <= d1; d = new Date(d.getTime() + 864e5)) days[d.toLocaleDateString('en-CA', { timeZone: TZ })] = { m: 0, p: 0 };
    V.forEach(function (v) { var k = dayKey(v.started_at); days[k] = days[k] || { m: 0, p: 0 }; if (v.mem) days[k].m++; else days[k].p++; });
    var labels = Object.keys(days).sort();
    chart('anDaily', { type: 'bar', data: { labels: labels.map(function (l) { return l.slice(5); }), datasets: [
      { label: 'Members', data: labels.map(function (l) { return days[l].m; }), backgroundColor: '#70110c', stack: 's' },
      { label: 'Public', data: labels.map(function (l) { return days[l].p; }), backgroundColor: '#c69a3f', stack: 's' }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } }, scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, beginAtZero: true, ticks: { precision: 0 } } } } });

    var src = top(count(V.filter(function (v) { return v.source !== 'Internal'; }), function (v) { return v.source || 'Direct'; }), 8);
    chart('anSources', { type: 'bar', data: { labels: src.map(function (s) { return s[0]; }), datasets: [{ label: 'Page views', data: src.map(function (s) { return s[1]; }), backgroundColor: '#70110c' }] },
      options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } }, y: { grid: { display: false } } } } });
    var dev = top(count(V, function (v) { return v.device; }), 5);
    chart('anDevices', { type: 'doughnut', data: { labels: dev.map(function (s) { return s[0]; }), datasets: [{ data: dev.map(function (s) { return s[1]; }), backgroundColor: ['#70110c', '#c69a3f', '#3a2e28', '#a07a2c', '#d9ccb4'] }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } } });

    /* pages */
    var pg = {};
    V.forEach(function (v) {
      var p = pg[v.path] = pg[v.path] || { title: v.title, n: 0, vis: {}, t: 0, tn: 0, sc: 0, m: 0 };
      p.n++; p.vis[v.visitor_id] = 1; if (v.duration_s > 0) { p.t += v.duration_s; p.tn++; } p.sc += v.max_scroll; if (v.mem) p.m++;
    });
    var pages = Object.keys(pg).map(function (k) { return [k, pg[k]]; }).sort(function (a, b) { return b[1].n - a[1].n; });
    $('anPages').innerHTML = table(['Page', 'Views', 'Visitors', 'Avg time', 'Total time', 'Avg scroll', 'Members'], pages.slice(0, 40).map(function (p) {
      var x = p[1]; return { cells: ['<a href="' + esc(p[0]) + '" target="_blank" rel="noopener">' + esc(p[0]) + '</a><div class="an-sub-t">' + esc(x.title || '') + '</div>', num(x.n), num(Object.keys(x.vis).length),
        dur(x.tn ? x.t / x.tn : 0), dur(x.t), Math.round(x.sc / x.n) + '%', pct(x.m, x.n)] };
    }));
    var byTime = pages.slice().sort(function (a, b) { return b[1].t - a[1].t; }).slice(0, 10);
    $('anTimePages').innerHTML = table(['Page', 'Total time spent', 'Avg per view'], byTime.map(function (p) { return { cells: [esc(p[0]), dur(p[1].t), dur(p[1].tn ? p[1].t / p[1].tn : 0)] }; }));

    /* entry / exit */
    var entry = {}, exit = {};
    sKeys.forEach(function (k) { var s = sessions[k].slice().sort(function (a, b) { return a.started_at < b.started_at ? -1 : 1; }); entry[s[0].path] = (entry[s[0].path] || 0) + 1; var l = s[s.length - 1].path; exit[l] = (exit[l] || 0) + 1; });
    $('anEntry').innerHTML = table(['Landing page', 'Visits'], top(entry, 10).map(function (r) { return { cells: [esc(r[0]), num(r[1])] }; }));
    $('anExit').innerHTML = table(['Last page before leaving', 'Visits'], top(exit, 10).map(function (r) { return { cells: [esc(r[0]), num(r[1])] }; }));

    /* sources detail */
    var srcAll = top(count(V, function (v) { return v.source || 'Direct'; }), 15);
    $('anSrcT').innerHTML = table(['Source', 'Page views'], srcAll.map(function (r) { return { cells: [esc(r[0]), num(r[1])] }; }));
    var camp = top(count(V, function (v) { return v.utm_campaign; }), 10);
    $('anCamp').innerHTML = table(['Campaign (utm_campaign)', 'Page views'], camp.map(function (r) { return { cells: [esc(r[0]), num(r[1])] }; }), 'No campaign links used yet. Add ?utm_source=instagram&utm_campaign=j5 to links you share.');
    $('anTech').innerHTML = table(['Browser', 'Views'], top(count(V, function (v) { return v.browser; }), 8).map(function (r) { return { cells: [esc(r[0]), num(r[1])] }; })) +
      table(['System', 'Views'], top(count(V, function (v) { return v.os; }), 8).map(function (r) { return { cells: [esc(r[0]), num(r[1])] }; })) +
      table(['Time zone', 'Views'], top(count(V, function (v) { return v.tz; }), 8).map(function (r) { return { cells: [esc(r[0]), num(r[1])] }; }));

    /* busiest hours heatmap */
    var grid = []; for (var i = 0; i < 7; i++) { grid.push(new Array(24).fill(0)); }
    V.forEach(function (v) { var p = parts(v.started_at); grid[p.dow][p.hr]++; });
    var mx = Math.max.apply(null, grid.map(function (r) { return Math.max.apply(null, r); })) || 1;
    var dn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    $('anHeat').innerHTML = '<div class="an-heat"><div></div>' + Array.from({ length: 24 }, function (_, h) { return '<div class="an-hh">' + (h % 3 ? '' : (h % 12 || 12) + (h < 12 ? 'a' : 'p')) + '</div>'; }).join('') +
      grid.map(function (row, di) { return '<div class="an-hd">' + dn[di] + '</div>' + row.map(function (c, h) { var a = c / mx; return '<div class="an-hc" title="' + dn[di] + ' ' + ((h % 12) || 12) + (h < 12 ? 'am' : 'pm') + ': ' + c + ' views" style="background:rgba(112,17,12,' + (c ? 0.12 + a * 0.88 : 0.04) + ')"></div>'; }).join(''); }).join('') + '</div>';

    /* clicks */
    var ev = {}; E.forEach(function (e) { var k = e.name + '\u0001' + (e.label || '') + '\u0001' + (e.target || ''); ev[k] = (ev[k] || 0) + 1; });
    var NAMES = { outbound_click: 'Outside link', link_click: 'Site link', button_click: 'Button', phone_call: 'Phone call', email_click: 'Email', download: 'Download', form_submit: 'Form sent' };
    $('anClicks').innerHTML = table(['Type', 'What they clicked', 'Goes to', 'Clicks'], top(ev, 40).map(function (r) {
      var p = r[0].split('\u0001'); return { cells: [esc(NAMES[p[0]] || p[0]), esc(p[1]), '<span class="an-sub-t">' + esc(p[2]).slice(0, 90) + '</span>', num(r[1])] };
    }));

    /* members */
    var mem = {};
    V.filter(function (v) { return v.mem; }).forEach(function (v) {
      var k = v.who || 'unknown'; var m = mem[k] = mem[k] || { views: 0, t: 0, sess: {}, last: v.started_at, pages: {}, portal: 0 };
      m.views++; m.t += v.duration_s; m.sess[v.session_id] = 1; if (v.started_at > m.last) m.last = v.started_at; m.pages[v.path] = (m.pages[v.path] || 0) + 1; if (/^\/portal\//.test(v.path)) m.portal++;
    });
    var mrows = Object.keys(mem).map(function (k) { return [k, mem[k]]; }).sort(function (a, b) { return b[1].last < a[1].last ? -1 : 1; });
    $('anMembers').innerHTML = table(['Brother', 'Visits', 'Page views', 'Portal views', 'Time on site', 'Most viewed', 'Last seen'], mrows.map(function (r) {
      var m = r[1], fav = top(m.pages, 1)[0];
      return { attrs: ' class="an-click" data-member="' + esc(r[0]) + '"', cells: ['<strong>' + esc(r[0] === 'unknown' ? 'Member (not signed in recently)' : (names[r[0]] || 'Member')) + '</strong>', num(Object.keys(m.sess).length), num(m.views), num(m.portal), dur(m.t), fav ? esc(fav[0]) : '', when(m.last)] };
    }), 'No signed-in brothers have visited in this period.');
    $('anMemberDetail').innerHTML = '';

    /* recent visits */
    var recent = V.slice().sort(function (a, b) { return a.started_at < b.started_at ? 1 : -1; }).slice(0, 40);
    $('anRecent').innerHTML = table(['When', 'Who', 'Page', 'From', 'Device', 'Time', 'Scroll'], recent.map(function (v) {
      return { cells: [when(v.started_at), v.mem ? '<span class="an-tag an-m">' + esc(v.who ? (names[v.who] || 'Member') : 'Member') + '</span>' : '<span class="an-tag an-p">Public' + (v.is_new_visitor ? ' \u00b7 new' : '') + '</span>',
        esc(v.path), esc(v.source || ''), esc(v.device + ' \u00b7 ' + v.browser), dur(v.duration_s), v.max_scroll + '%'] };
    }));
  }
  $('anMembers') && root.addEventListener('click', function (e) {
    var tr = e.target.closest && e.target.closest('tr[data-member]'); if (!tr || !data) return;
    var id = tr.getAttribute('data-member');
    var list = data.views.filter(function (v) { return v.mem && (v.who || 'unknown') === id; }).sort(function (a, b) { return a.started_at < b.started_at ? 1 : -1; }).slice(0, 60);
    $('anMemberDetail').innerHTML = '<h4 class="an-h4">Recent pages: ' + esc(id === 'unknown' ? 'Member (not signed in recently)' : (names[id] || 'Member')) + '</h4>' +
      table(['When', 'Page', 'Time', 'Scroll', 'Device'], list.map(function (v) { return { cells: [when(v.started_at), esc(v.path) + '<div class="an-sub-t">' + esc(v.title || '') + '</div>', dur(v.duration_s), v.max_scroll + '%', esc(v.device)] }; }));
    $('anMemberDetail').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  ['anAud', 'anArea'].forEach(function (id) { $(id).addEventListener('change', render); });
  $('anRange').addEventListener('change', load);
  $('anRefresh').addEventListener('click', load);
  $('anCsv').addEventListener('click', function () {
    if (!data) return;
    var f = filtered().views, cols = ['started_at', 'path', 'title', 'who', 'mem', 'source', 'utm_campaign', 'device', 'browser', 'os', 'tz', 'duration_s', 'max_scroll', 'is_new_visitor', 'visitor_id', 'session_id'];
    var csv = [cols.join(',')].concat(f.map(function (v) {
      return cols.map(function (c) { var x = c === 'who' ? (v.who ? names[v.who] || v.who : '') : c === 'mem' ? (v.mem ? 'member' : 'public') : v[c]; x = x == null ? '' : String(x); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }).join(',');
    })).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'dla-site-analytics.csv'; a.click();
  });

  /* Google & Clarity */
  var settingsLoaded = false;
  async function loadSettings() {
    if (settingsLoaded) return;
    var r = await sb.from('site_settings').select('key,value').in('key', ['ga_measurement_id', 'clarity_project_id', 'looker_embed_url']);
    var cfg = {}; (r.data || []).forEach(function (x) { cfg[x.key] = x.value || ''; });
    $('anGa').value = cfg.ga_measurement_id || ''; $('anClarity').value = cfg.clarity_project_id || ''; $('anLooker').value = cfg.looker_embed_url || '';
    showExt(cfg); settingsLoaded = true;
  }
  function showExt(cfg) {
    $('anGaState').innerHTML = cfg.ga_measurement_id ? '<span class="an-tag an-m">On</span> ' + esc(cfg.ga_measurement_id) : '<span class="an-tag an-p">Not set up</span>';
    $('anClState').innerHTML = cfg.clarity_project_id ? '<span class="an-tag an-m">On</span> ' + esc(cfg.clarity_project_id) : '<span class="an-tag an-p">Not set up</span>';
    var u = cfg.looker_embed_url || '';
    $('anLookerFrame').innerHTML = /^https:\/\/lookerstudio\.google\.com\/embed\//.test(u) ? '<iframe src="' + esc(u) + '" title="Google Analytics report" loading="lazy" allowfullscreen sandbox="allow-storage-access-by-user-activation allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"></iframe>' : '<p class="an-empty">Paste a Looker Studio embed link above to see your Google Analytics report here.</p>';
  }
  $('anExtForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var ga = $('anGa').value.trim().toUpperCase(), cl = $('anClarity').value.trim(), lk = $('anLooker').value.trim();
    var m = $('anExtMsg');
    if (ga && !/^G-[A-Z0-9]{4,20}$/.test(ga)) { m.textContent = 'The Google Analytics ID should look like G-ABC123XYZ.'; m.style.color = '#a11'; return; }
    if (cl && !/^[a-z0-9]{6,20}$/i.test(cl)) { m.textContent = 'The Clarity project ID is the short code in your Clarity setup (letters and numbers).'; m.style.color = '#a11'; return; }
    if (lk && !/^https:\/\/lookerstudio\.google\.com\/embed\//.test(lk)) { m.textContent = 'The Looker Studio link must start with https://lookerstudio.google.com/embed/'; m.style.color = '#a11'; return; }
    var rows = [{ key: 'ga_measurement_id', value: ga || null, is_public: true }, { key: 'clarity_project_id', value: cl || null, is_public: true }, { key: 'looker_embed_url', value: lk || null, is_public: false }];
    var r = await sb.from('site_settings').upsert(rows, { onConflict: 'key' });
    if (r.error) { m.textContent = 'Save failed: ' + r.error.message; m.style.color = '#a11'; return; }
    m.textContent = 'Saved. Every page on the site starts using these within a minute.'; m.style.color = '#1d7a3a';
    showExt({ ga_measurement_id: ga, clarity_project_id: cl, looker_embed_url: lk });
  });

  document.querySelectorAll('.admin-tab-btn[data-panel="panel-analytics"]').forEach(function (b) { b.addEventListener('click', function () { if (!loaded) load(); }); });
  if (root.classList.contains('active')) load();
})();
