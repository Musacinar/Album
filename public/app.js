const $ = id => document.getElementById(id);
const [grid, modal, msg, file] = ['grid', 'modal', 'msg', 'file'].map($);
let current;
const api = async (path = '', opts) => {
  const r = await fetch('/api/photos' + path, opts);
  if (r.status === 401) { location.href = '/login.html'; throw new Error('Oturum kapalı'); }
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'İşlem başarısız');
  return r.status === 204 ? null : r.json();
};
const fmt = b => b < 1048576 ? Math.ceil(b / 1024) + ' KB' : (b / 1048576).toFixed(1) + ' MB';

async function load() {
  const photos = await api();
  $('count').textContent = photos.length + ' fotoğraf';
  grid.replaceChildren(...photos.map(p => {
    const b = document.createElement('button'), i = new Image();
    i.loading = 'lazy'; i.src = p.thumb; i.alt = p.name; b.append(i);
    b.onclick = () => {
      current = p; $('title').textContent = p.name; $('meta').textContent = fmt(p.size);
      $('big').src = p.src; $('big').alt = p.name; $('dl').href = p.download; modal.showModal();
    };
    return b;
  }));
}
async function thumbnail(f) {
  const img = await createImageBitmap(f);
  const s = Math.min(1, 400 / Math.max(img.width, img.height));
  const c = Object.assign(document.createElement('canvas'), { width: img.width * s, height: img.height * s });
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/jpeg', 0.8));
}
async function upload(files) {
  const failed = [];
  for (const [n, f] of files.entries()) {
    msg.textContent = `Yükleniyor ${n + 1}/${files.length}`;
    try {
      const t = await thumbnail(f);
      const u = await api('', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: f.name, type: f.type, size: f.size, thumbSize: t.size }) });
      for (const [url, body, type] of [[u.thumb, t, 'image/jpeg'], [u.photo, f, f.type]]) {
        const r = await fetch(url, { method: 'PUT', headers: { 'Content-Type': type }, body });
        if (!r.ok) throw new Error('R2 yüklemeyi reddetti');
      }
    } catch (e) { failed.push(`${f.name}: ${e.message}`); }
  }
  msg.textContent = failed.join(', ');
  await load();
}
$('up').onclick = $('drop').onclick = () => file.click();
file.onchange = async () => { await upload([...file.files]); file.value = ''; };
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); upload([...e.dataTransfer.files]); });
$('shut').onclick = () => modal.close();
$('del').onclick = async () => {
  if (!confirm('Bu fotoğraf kalıcı olarak silinsin mi?')) return;
  await api('?id=' + encodeURIComponent(current.id), { method: 'DELETE' });
  modal.close(); await load();
};
$('out').onclick = async () => { await fetch('/api/login', { method: 'DELETE' }); location.href = '/login.html'; };
load().catch(e => msg.textContent = e.message);
