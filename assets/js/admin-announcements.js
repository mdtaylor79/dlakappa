/* Admin: Announcements & Flyers (table public.site_announcements, bucket site-flyers).
   Public pages show only published items between their start and end times. */
(function () {
  var root = document.getElementById('panel-announcements');
  if (!root || typeof dlaSupabase === 'undefined') return;
  var sb = dlaSupabase, rows = [], editingId = null, loaded = false;
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function toLocal(iso) { if (!iso) return ''; var d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); }
  function fromLocal(v) { return v ? new Date(v).toISOString() : null; }
  function fmt(iso) { return iso ? new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''; }
  function status(r) {
    var now = Date.now();
    if (!r.published) return ['Hidden', '#777'];
    if (now < Date.parse(r.starts_at)) return ['Scheduled', '#a07a2c'];
    if (now >= Date.parse(r.ends_at)) return ['Expired', '#999'];
    return ['Live', '#1d7a3a'];
  }
  function msg(t, bad) { var m = $('annMsg'); m.textContent = t; m.style.color = bad ? '#a11' : '#1d7a3a'; }

  function syncKind() {
    var flyer = $('annKind').value === 'flyer';
    root.querySelectorAll('.ann-flyer-only').forEach(function (el) { el.style.display = flyer ? '' : 'none'; });
  }
  function resetForm() {
    editingId = null; $('annForm').reset(); $('annFormTitle').textContent = 'New announcement or flyer';
    $('annSave').textContent = 'Publish'; $('annCancel').style.display = 'none';
    var now = new Date(); $('annStart').value = toLocal(now.toISOString());
    var end = new Date(now.getTime() + 14 * 864e5); $('annEnd').value = toLocal(end.toISOString());
    $('annPreview').innerHTML = ''; $('annImageUrl').value = ''; $('annClearImg').style.display = 'none'; $('annPublished').checked = true;
    $('annHome').checked = true; $('annEvents').checked = true; syncKind();
  }
  function fill(r) {
    editingId = r.id; $('annFormTitle').textContent = 'Edit: ' + r.title; $('annSave').textContent = 'Save changes'; $('annCancel').style.display = '';
    $('annKind').value = r.kind; $('annTitle').value = r.title || ''; $('annBody').value = r.body || '';
    $('annLink').value = r.link_url || ''; $('annLinkLabel').value = r.link_label || '';
    $('annEventDate').value = toLocal(r.event_date); $('annLocation').value = r.location || ''; $('annHost').value = r.host || '';
    $('annStart').value = toLocal(r.starts_at); $('annEnd').value = toLocal(r.ends_at);
    $('annHome').checked = r.show_on_home; $('annEvents').checked = r.show_on_events; $('annPublished').checked = r.published;
    $('annImageUrl').value = r.image_url || ''; $('annPreview').innerHTML = r.image_url ? '<img src="' + esc(r.image_url) + '" alt="">' : ''; $('annClearImg').style.display = r.image_url ? '' : 'none';
    syncKind(); root.scrollIntoView({ behavior: 'smooth' });
  }
  function render() {
    var list = $('annList');
    if (!rows.length) { list.innerHTML = '<p class="ann-empty">Nothing yet. Use the form to post your first announcement or flyer.</p>'; return; }
    list.innerHTML = rows.map(function (r) {
      var s = status(r);
      var where = [r.show_on_home ? 'Homepage' : '', r.show_on_events ? 'Events page' : ''].filter(Boolean).join(' + ') || 'Nowhere';
      return '<div class="ann-row">' +
        (r.image_url ? '<img class="ann-thumb" src="' + esc(r.image_url) + '" alt="">' : '<div class="ann-thumb ann-thumb-txt">' + (r.kind === 'flyer' ? 'Flyer' : 'Note') + '</div>') +
        '<div class="ann-info"><div class="ann-title">' + esc(r.title) + ' <span class="ann-badge" style="background:' + s[1] + '">' + s[0] + '</span></div>' +
        '<div class="ann-meta">' + (r.kind === 'flyer' ? 'Flyer' : 'Announcement') + ' \u00b7 ' + esc(where) + ' \u00b7 shows ' + esc(fmt(r.starts_at)) + ' to ' + esc(fmt(r.ends_at)) + '</div></div>' +
        '<div class="ann-actions"><button type="button" data-edit="' + r.id + '">Edit</button><button type="button" data-del="' + r.id + '" class="ann-del">Delete</button></div></div>';
    }).join('');
  }
  async function load() {
    var res = await sb.from('site_announcements').select('*').order('ends_at', { ascending: false });
    if (res.error) { $('annList').innerHTML = '<p class="ann-empty">Could not load: ' + esc(res.error.message) + '</p>'; return; }
    rows = res.data || []; render(); loaded = true;
  }
  async function upload(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Please choose a JPG, PNG or WebP image.');
    if (file.size > 8 * 1024 * 1024) throw new Error('Image must be under 8 MB.');
    var ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    var path = new Date().toISOString().slice(0, 10) + '/' + Math.random().toString(36).slice(2, 10) + '.' + ext;
    var up = await sb.storage.from('site-flyers').upload(path, file, { contentType: file.type, upsert: false });
    if (up.error) throw up.error;
    return sb.storage.from('site-flyers').getPublicUrl(path).data.publicUrl;
  }

  $('annKind').addEventListener('change', syncKind);
  $('annFile').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return;
    $('annPreview').innerHTML = '<img src="' + URL.createObjectURL(f) + '" alt="">'; $('annClearImg').style.display = '';
  });
  $('annClearImg').addEventListener('click', function () { $('annFile').value = ''; $('annImageUrl').value = ''; $('annPreview').innerHTML = ''; this.style.display = 'none'; });
  $('annCancel').addEventListener('click', resetForm);
  $('annList').addEventListener('click', async function (e) {
    var id = e.target.getAttribute('data-edit');
    if (id) { var r = rows.find(function (x) { return x.id === id; }); if (r) fill(r); return; }
    id = e.target.getAttribute('data-del');
    if (id) {
      var r2 = rows.find(function (x) { return x.id === id; });
      if (!confirm('Delete "' + (r2 ? r2.title : 'this item') + '"? It will come off the website right away.')) return;
      var d = await sb.from('site_announcements').delete().eq('id', id);
      if (d.error) { msg('Delete failed: ' + d.error.message, true); return; }
      msg('Deleted.'); if (editingId === id) resetForm(); load();
    }
  });
  $('annForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var btn = $('annSave'); btn.disabled = true; msg('Saving...');
    try {
      var start = fromLocal($('annStart').value), end = fromLocal($('annEnd').value);
      if (!start || !end || Date.parse(end) <= Date.parse(start)) throw new Error('The end time must be after the start time.');
      var link = $('annLink').value.trim();
      if (link && !/^(https?:\/\/|\/)/i.test(link)) link = 'https://' + link;
      var img = $('annImageUrl').value || null, f = $('annFile').files[0];
      if (f) img = await upload(f);
      var kind = $('annKind').value;
      if (kind === 'flyer' && !img) throw new Error('A flyer needs an image. Choose the flyer file.');
      var rec = {
        kind: kind, title: $('annTitle').value.trim(), body: $('annBody').value.trim() || null,
        link_url: link || null, link_label: $('annLinkLabel').value.trim() || null,
        image_url: img, event_date: kind === 'flyer' ? fromLocal($('annEventDate').value) : null,
        location: kind === 'flyer' ? ($('annLocation').value.trim() || null) : null,
        host: kind === 'flyer' ? ($('annHost').value.trim() || null) : null,
        starts_at: start, ends_at: end, show_on_home: $('annHome').checked, show_on_events: $('annEvents').checked,
        published: $('annPublished').checked
      };
      var res = editingId ? await sb.from('site_announcements').update(rec).eq('id', editingId) : await sb.from('site_announcements').insert(rec);
      if (res.error) throw res.error;
      msg(editingId ? 'Saved. The website updates right away.' : 'Published. It will show on the website during the dates you set.');
      resetForm(); load();
    } catch (err) { msg(err.message || String(err), true); }
    btn.disabled = false;
  });

  resetForm();
  document.querySelectorAll('.admin-tab-btn[data-panel="panel-announcements"]').forEach(function (b) { b.addEventListener('click', function () { if (!loaded) load(); }); });
  if (root.classList.contains('active') || location.hash === '#announcements') load();
})();
