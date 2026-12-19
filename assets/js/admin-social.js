/* Admin: Social Media links (table public.site_social_links) + posting shortcuts. */
(function () {
  var root = document.getElementById('panel-social');
  if (!root || typeof dlaSupabase === 'undefined') return;
  var sb = dlaSupabase, rows = [], editingId = null, loaded = false;
  var $ = function (id) { return document.getElementById(id); };
  var SEC = { chapter: 'The Chapter', 'kappa-league': 'Kappa League', link: 'Quick Links' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function msg(t, bad) { var m = $('socMsg'); m.textContent = t; m.style.color = bad ? '#a11' : '#1d7a3a'; }
  function reset() {
    editingId = null; $('socForm').reset(); $('socFormTitle').textContent = 'Add a link';
    $('socSave').textContent = 'Add link'; $('socCancel').style.display = 'none'; $('socActive').checked = true;
  }
  function fill(r) {
    editingId = r.id; $('socFormTitle').textContent = 'Edit: ' + r.label; $('socSave').textContent = 'Save changes'; $('socCancel').style.display = '';
    $('socSection').value = r.section; $('socPlatform').value = r.platform; $('socLabel').value = r.label; $('socHandle').value = r.handle || '';
    $('socUrl').value = r.url; $('socOrder').value = r.sort_order; $('socFooter').checked = r.show_in_footer; $('socActive').checked = r.active;
    root.scrollIntoView({ behavior: 'smooth' });
  }
  function render() {
    var out = '';
    Object.keys(SEC).forEach(function (s) {
      var list = rows.filter(function (r) { return r.section === s; });
      out += '<h3 class="soc-h">' + SEC[s] + '</h3>';
      if (!list.length) { out += '<p class="ann-empty">None yet.</p>'; return; }
      out += list.map(function (r) {
        return '<div class="ann-row"><div class="ann-info"><div class="ann-title">' + esc(r.label) + (r.handle ? ' <span style="font-weight:400;color:#666">' + esc(r.handle) + '</span>' : '') +
          (r.active ? '' : ' <span class="ann-badge" style="background:#777">Hidden</span>') + (r.show_in_footer ? ' <span class="ann-badge" style="background:#a07a2c">Homepage icon</span>' : '') + '</div>' +
          '<div class="ann-meta">' + esc(r.platform) + ' \u00b7 order ' + r.sort_order + ' \u00b7 <a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.url) + '</a></div></div>' +
          '<div class="ann-actions"><button type="button" data-edit="' + r.id + '">Edit</button><button type="button" data-del="' + r.id + '" class="ann-del">Delete</button></div></div>';
      }).join('');
    });
    $('socList').innerHTML = out;
  }
  async function load() {
    var res = await sb.from('site_social_links').select('*').order('section').order('sort_order');
    if (res.error) { $('socList').innerHTML = '<p class="ann-empty">Could not load: ' + esc(res.error.message) + '</p>'; return; }
    rows = res.data || []; render(); loaded = true;
  }
  $('socCancel').addEventListener('click', reset);
  $('socList').addEventListener('click', async function (e) {
    var id = e.target.getAttribute('data-edit');
    if (id) { var r = rows.find(function (x) { return x.id === id; }); if (r) fill(r); return; }
    id = e.target.getAttribute('data-del');
    if (id) {
      var r2 = rows.find(function (x) { return x.id === id; });
      if (!confirm('Delete "' + (r2 ? r2.label : 'this link') + '"? It will come off the website right away.')) return;
      var d = await sb.from('site_social_links').delete().eq('id', id);
      if (d.error) { msg('Delete failed: ' + d.error.message, true); return; }
      msg('Deleted.'); if (editingId === id) reset(); load();
    }
  });
  $('socForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var btn = $('socSave'); btn.disabled = true; msg('Saving...');
    try {
      var url = $('socUrl').value.trim();
      if (url && !/^(https?:\/\/|\/)/i.test(url)) url = 'https://' + url;
      if (!$('socLabel').value.trim() || !url) throw new Error('Name and link are required.');
      var rec = { section: $('socSection').value, platform: $('socPlatform').value, label: $('socLabel').value.trim(),
        handle: $('socHandle').value.trim() || null, url: url, sort_order: parseInt($('socOrder').value, 10) || 0,
        show_in_footer: $('socFooter').checked, active: $('socActive').checked };
      var res = editingId ? await sb.from('site_social_links').update(rec).eq('id', editingId) : await sb.from('site_social_links').insert(rec);
      if (res.error) throw res.error;
      msg(editingId ? 'Saved. The website updates right away.' : 'Added. It is on the Follow Us page now.');
      reset(); load();
    } catch (err) { msg(err.message || String(err), true); }
    btn.disabled = false;
  });
  reset();
  document.querySelectorAll('.admin-tab-btn[data-panel="panel-social"]').forEach(function (b) { b.addEventListener('click', function () { if (!loaded) load(); }); });
  if (root.classList.contains('active')) load();
})();
