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
  fetch(URL, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } })
    .then(function (r) { return r.ok ? r.json() : []; })
    .then(function (rows) {
      if (!Array.isArray(rows)) return;
      if (strip) {
        var a = rows.filter(function (r) { return r.show_on_home; });
        if (a.length) {
          var slides = a.map(function (r, i) {
            var u = safeUrl(r.link_url), im = safeUrl(r.image_url);
            var pic = im ? (u ? '<a class="ann-strip-pic" href="' + esc(u) + '"' + ext(u) + ' tabindex="-1" aria-hidden="true">' : '<span class="ann-strip-pic">') +
              '<img src="' + esc(im) + '" alt="" decoding="async">' + (u ? '</a>' : '</span>') : '';
            var date = r.event_date ? '<span class="ann-strip-date">' + esc(when(r.event_date)) + '</span> ' : '';
            return '<div class="ann-strip-row' + (im ? ' has-pic' : '') + '" role="group" aria-roledescription="slide" aria-label="' + (i + 1) + ' of ' + a.length + '"' + (i ? ' hidden' : '') + '>' + pic +
              '<p class="ann-strip-item">' + date + '<strong>' + esc(r.title) + '</strong>' + (r.body && r.kind !== 'flyer' ? ' <span>' + esc(r.body) + '</span>' : '') +
              (r.location ? ' <span class="ann-strip-loc">' + esc(r.location) + '</span>' : '') +
              (u ? ' <a href="' + esc(u) + '"' + ext(u) + '>' + esc(r.link_label || 'Details') + ' &rarr;</a>' : '') + '</p></div>';
          }).join('');
          var many = a.length > 1;
          strip.innerHTML = '<div class="ann-strip-in"><span class="ann-strip-tag">' + (many ? 'Upcoming' : 'Announcement') + '</span>' +
            '<div class="ann-strip-items" aria-live="off">' + slides + '</div>' +
            (many ? '<div class="ann-strip-nav"><button type="button" class="ann-strip-btn" data-d="-1" aria-label="Previous announcement">&#8249;</button>' +
              '<span class="ann-strip-count" aria-hidden="true">1 / ' + a.length + '</span>' +
              '<button type="button" class="ann-strip-btn" data-d="1" aria-label="Next announcement">&#8250;</button>' +
              '<button type="button" class="ann-strip-btn ann-strip-pause" aria-label="Pause rotation">&#10074;&#10074;</button></div>' : '') + '</div>';
          if (many) strip.setAttribute('aria-roledescription', 'carousel');
          strip.hidden = false;
          if (many) {
            var rowsEl = strip.querySelectorAll('.ann-strip-row'), cur = 0, timer = null, paused = false, hover = false;
            var count = strip.querySelector('.ann-strip-count'), pauseBtn = strip.querySelector('.ann-strip-pause');
            var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
            var box = strip.querySelector('.ann-strip-items');
            var phone = window.matchMedia && matchMedia('(max-width: 600px)');
            function isPhone() { return phone && phone.matches; }
            function go(n) {
              if (isPhone()) {
                cur = (n + rowsEl.length) % rowsEl.length;
                box.scrollTo({ left: rowsEl[cur].offsetLeft - box.offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
                count.textContent = (cur + 1) + ' / ' + rowsEl.length;
                return;
              }
              rowsEl[cur].hidden = true; cur = (n + rowsEl.length) % rowsEl.length; rowsEl[cur].hidden = false;
              rowsEl[cur].classList.remove('ann-in'); void rowsEl[cur].offsetWidth; rowsEl[cur].classList.add('ann-in');
              count.textContent = (cur + 1) + ' / ' + rowsEl.length;
            }
            function tick() { clearInterval(timer); timer = null; if (!paused && !hover) timer = setInterval(function () { go(cur + 1); }, 6000); }
            strip.querySelectorAll('.ann-strip-btn[data-d]').forEach(function (b) {
              b.addEventListener('click', function () { go(cur + (+b.getAttribute('data-d'))); tick(); });
            });
            pauseBtn.addEventListener('click', function () {
              paused = !paused; pauseBtn.innerHTML = paused ? '&#9654;' : '&#10074;&#10074;';
              pauseBtn.setAttribute('aria-label', paused ? 'Play rotation' : 'Pause rotation'); tick();
            });
            strip.addEventListener('mouseenter', function () { hover = true; tick(); });
            strip.addEventListener('mouseleave', function () { hover = false; tick(); });
            strip.addEventListener('focusin', function () { hover = true; tick(); });
            strip.addEventListener('focusout', function () { hover = false; tick(); });
            box.addEventListener('scroll', function () {
              if (!isPhone()) return;
              var i = Math.round(box.scrollLeft / (rowsEl[0].offsetWidth + 12));
              if (i !== cur && i >= 0 && i < rowsEl.length) { cur = i; count.textContent = (cur + 1) + ' / ' + rowsEl.length; }
            }, { passive: true });
            box.addEventListener('touchstart', function () { hover = true; tick(); }, { passive: true });
            box.addEventListener('touchend', function () { setTimeout(function () { hover = false; tick(); }, 4000); }, { passive: true });
            if (reduce) { paused = true; pauseBtn.innerHTML = '&#9654;'; pauseBtn.setAttribute('aria-label', 'Play rotation'); }
            tick();
          }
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
