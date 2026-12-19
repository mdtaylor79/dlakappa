/* Social links, managed in Portal > Admin > Social Media (table public.site_social_links).
   Pages keep their built-in links if the database can't be reached. */
(function () {
  var targets = document.querySelectorAll('#soc-chapter, #soc-kappa-league, #soc-link, #followRow');
  if (!targets.length) return;
  var URL = 'https://eithccduveikejdhvnmq.supabase.co/rest/v1/site_social_links?select=section,platform,label,handle,url,show_in_footer,sort_order&order=sort_order.asc';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVpdGhjY2R1dmVpa2VqZGh2bm1xIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQyODU4MDYsImV4cCI6MjA5OTg2MTgwNn0.fuqE-f5TjxvN1xuxfJqstnlvVF22VdKkwRLdsGMQcoQ';
  var ICON = { facebook: '/img/social/facebook.svg', instagram: '/img/social/instagram.svg', youtube: '/img/social/youtube.svg', x: '/img/social/x.svg', tiktok: '/img/social/tiktok.svg', linkedin: '/img/social/link.svg', threads: '/img/social/link.svg', website: '/img/social/link.svg' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function ok(u) { return /^(https?:\/\/|\/)/i.test(u || ''); }
  function ext(u) { return /^https?:/i.test(u) ? ' target="_blank" rel="noopener"' : ''; }
  fetch(URL, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (rows) {
      if (!Array.isArray(rows) || !rows.length) return;
      rows = rows.filter(function (r) { return ok(r.url); });
      ['chapter', 'kappa-league', 'link'].forEach(function (sec) {
        var el = document.getElementById('soc-' + sec); if (!el) return;
        var list = rows.filter(function (r) { return r.section === sec; });
        if (!list.length) return;
        el.innerHTML = list.map(function (r) {
          return '<a class="soc-card" href="' + esc(r.url) + '"' + ext(r.url) + '><img src="' + (ICON[r.platform] || ICON.website) + '" alt="" width="44" height="44">' +
            '<span class="soc-txt"><span class="soc-label">' + esc(r.label) + '</span>' + (r.handle ? '<span class="soc-handle">' + esc(r.handle) + '</span>' : '') +
            '</span><span class="soc-go" aria-hidden="true">&rarr;</span></a>';
        }).join('');
      });
      var row = document.getElementById('followRow');
      if (row) {
        var f = rows.filter(function (r) { return r.show_in_footer && r.section !== 'link'; });
        if (f.length) row.innerHTML = f.map(function (r) {
          return '<a href="' + esc(r.url) + '"' + ext(r.url) + ' aria-label="' + esc(r.label + (r.handle ? ' ' + r.handle : '')) + '"><img src="' + (ICON[r.platform] || ICON.website) + '" alt="" width="40" height="40"></a>';
        }).join('');
      }
    })
    .catch(function () {});
})();
