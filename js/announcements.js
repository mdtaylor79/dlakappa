/* Public announcements & flyers, managed in Portal > Admin > Announcements & Flyers.
   The database only returns items that are published and inside their show dates. */
(function () {
  var URL = 'https://eithccduveikejdhvnmq.supabase.co/rest/v1/site_announcements?select=id,kind,title,body,image_url,link_url,link_label,event_date,location,host,show_on_home,show_on_events,sort_order&order=sort_order.asc,event_date.asc.nullslast';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVpdGhjY2R1dmVpa2VqZGh2bm1xIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQyODU4MDYsImV4cCI6MjA5OTg2MTgwNn0.fuqE-f5TjxvN1xuxfJqstnlvVF22VdKkwRLdsGMQcoQ';
  var strip = document.getElementById('siteAnnounce'), flyers = document.getElementById('flyers');
  if (!strip && !flyers) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function safeUrl(u) { return u && /^(https?:\/\/|\/)/i.test(u) ? u : ''; }
  function ext(u) { return /^https?:/i.test(u) ? ' target="_blank" rel="noopener"' : ''; }
  function when(iso) {
    var d = new Date(iso);
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Chicago' }) +
      ' \u00b7 ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago' });
  }
  var hidden = []; try { hidden = JSON.parse(sessionStorage.getItem('dla-ann-hide') || '[]'); } catch (e) {}
  fetch(URL, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } })
    .then(function (r) { return r.ok ? r.json() : []; })
    .then(function (rows) {
      if (!Array.isArray(rows)) return;
      if (strip) {
        var a = rows.filter(function (r) { return r.show_on_home && hidden.indexOf(r.id) < 0; });
        if (a.length) {
          strip.innerHTML = '<div class="ann-strip-in"><span class="ann-strip-tag">Announcement</span><div class="ann-strip-items">' +
            a.map(function (r) {
              var u = safeUrl(r.link_url);
              return '<p class="ann-strip-item"><strong>' + esc(r.title) + '</strong>' + (r.body ? ' <span>' + esc(r.body) + '</span>' : '') +
                (u ? ' <a href="' + esc(u) + '"' + ext(u) + '>' + esc(r.link_label || 'Details') + ' &rarr;</a>' : '') + '</p>';
            }).join('') + '</div><button type="button" class="ann-strip-x" aria-label="Dismiss announcement">&times;</button></div>';
          strip.hidden = false;
          strip.querySelector('.ann-strip-x').addEventListener('click', function () {
            try { sessionStorage.setItem('dla-ann-hide', JSON.stringify(hidden.concat(a.map(function (r) { return r.id; })))); } catch (e) {}
            strip.hidden = true;
          });
        }
      }
      if (flyers) {
        var f = rows.filter(function (r) { return r.show_on_events && r.kind === 'flyer' && r.image_url; });
        if (f.length) {
          flyers.querySelector('.flyer-grid').innerHTML = f.map(function (r) {
            var u = safeUrl(r.link_url), img = safeUrl(r.image_url);
            return '<article class="flyer-card">' +
              '<a class="flyer-img" href="' + esc(img) + '" target="_blank" rel="noopener" aria-label="Open full flyer: ' + esc(r.title) + '"><img src="' + esc(img) + '" alt="Flyer: ' + esc(r.title) + '" loading="lazy" decoding="async"></a>' +
              '<div class="flyer-body">' + (r.event_date ? '<div class="flyer-date">' + esc(when(r.event_date)) + '</div>' : '') +
              '<h3>' + esc(r.title) + '</h3>' + (r.location ? '<p class="flyer-loc">' + esc(r.location) + '</p>' : '') +
              (r.body ? '<p>' + esc(r.body) + '</p>' : '') + (r.host ? '<p class="flyer-host">Hosted by ' + esc(r.host) + '</p>' : '') +
              (u ? '<a class="flyer-btn" href="' + esc(u) + '"' + ext(u) + '>' + esc(r.link_label || 'Details') + '</a>' : '') + '</div></article>';
          }).join('');
          flyers.hidden = false;
          if (location.hash === '#flyers') flyers.scrollIntoView();
        }
      }
    })
    .catch(function () {});
})();
