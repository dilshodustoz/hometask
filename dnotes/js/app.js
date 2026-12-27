import * as S from './store.js';
import { Doc, take, blank, exportPDF, drawPaper, PAPERS, A4, isOpen } from './doc.js';
import { Pane } from './pane.js';
import { icon, upright } from './art.js';
import { uid } from './ink.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const make = (t, o = {}, ...kids) => { const e = Object.assign(document.createElement(t), o); e.append(...kids); return e; };
const ICONS = { settings: 'gear', open: 'open', blank: 'edit', folder: 'folder', home: 'home', side: 'side', undo: 'undo', redo: 'redo', split: 'split', export: 'share', present: 'play', swap: 'swap', unsplit: 'close', ball: 'ring', endshow: 'close' };
for (const [k, n] of Object.entries(ICONS)) for (const b of $$(`[data-do=${k}]`)) (b.querySelector('i') || b).insertAdjacentHTML('afterbegin', icon(n, b.closest('.new') ? 30 : 22));
$('#L h2 i').innerHTML = icon('eye', 20); $('#R h2 i').innerHTML = icon('cover', 20);

// What is chosen, remembered on this device

const INK = ['#18181B', '#E5322D', '#2563EB', '#12A150', '#EA580C', '#9333EA', '#FFFFFF'], MARK = ['#FFE94A', '#9BF07B', '#7FE3F5', '#FFB3D1', '#FFC078'];
const NAMES = { pen: 'Ruchka', marker: 'Marker', eraser: 'O\'chirg\'ich', line: 'Chiziq', arrow: 'Strelka', rect: 'To\'rtburchak', ellipse: 'Aylana', text: 'Matn', cover: 'Javobni yopish', laser: 'Lazer', hand: 'Surish', select: 'Tanlash' };
const COLORS = ['Qora', 'Qizil', 'Ko\'k', 'Yashil', 'To\'q sariq', 'Binafsha', 'Oq'];
const group = t => ({ marker: 'marker', text: 'text' }[t] || (['pen', 'line', 'arrow', 'rect', 'ellipse'].includes(t) ? 'ink' : null));
const RANGE = { ink: [1, 16], marker: [6, 50], text: [10, 96] };
const TINTS = ['#EA580C', '#DC2626', '#DB2777', '#7C3AED', '#2563EB', '#0E7490', '#15803D', '#52525B'];
const set = { tool: 'pen', shape: 'arrow', colors: { ink: '#E5322D', marker: '#FFE94A', text: '#2563EB' }, widths: { ink: 3, marker: 18, text: 22 }, dock: 'bottom', finger: false, whole: false, look: 'auto', tint: TINTS[0], side: false, split: .5 };
try { Object.assign(set, JSON.parse(localStorage.getItem('dnotes') || '{}')); } catch { }
const keep = () => { try { localStorage.setItem('dnotes', JSON.stringify(set)); } catch { } };
const dark = matchMedia('(prefers-color-scheme:dark)');
function dress() {
  const page = document.documentElement.dataset.theme, night = set.look === 'auto' ? (page ? page === 'dark' : dark.matches) : set.look === 'dark';
  document.documentElement.classList.toggle('night', night); document.documentElement.style.setProperty('--acc', set.tint);
}
dark.addEventListener('change', dress); new MutationObserver(dress).observe(document.documentElement, { attributeFilter: ['data-theme'] });

// Words over the page

let toastTimer;
function toast(text, act, f, long) {
  const t = $('#toast'); t.replaceChildren(make('span', { textContent: text })); clearTimeout(toastTimer);
  if (act) t.append(make('button', { textContent: act, onclick: () => { t.hidden = true; f(); } }));
  t.hidden = false; if (!long) toastTimer = setTimeout(() => t.hidden = true, act ? 7000 : 3200);
}
const quiet = () => { $('#toast').hidden = true; };
/** A dialog of the page. Resolves with what the pressed button gives; null when closed. */
function dialog(title, fill, buttons = [['Yopish', null]]) {
  const b = $('#box'); b.replaceChildren(make('h3', { textContent: title }));
  return new Promise(ok => {
    let done = false; const end = v => { if (done) return; done = true; b.close(); ok(v); };
    fill?.(b, end);
    if (buttons.length) b.append(make('div', { className: 'acts' }, ...buttons.map(([t, v, c]) => make('button', { textContent: t, className: c || '', onclick: () => end(typeof v === 'function' ? v() : v) }))));
    b.onclose = () => { if (!done) { done = true; ok(null); } };
    b.onclick = e => { if (e.target === b) { const r = b.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) end(null); } };
    b.showModal();
  });
}
const ask = (title, value = '', o = {}) => dialog(title, (b, end) => {
  if (o.note) b.append(make('p', { textContent: o.note }));
  const i = make('input', { type: o.type || 'text', value, id: 'answer', ariaLabel: title, enterKeyHint: 'done', autocomplete: 'off' }); if (o.type === 'number') i.inputMode = 'numeric';
  i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); end(i.value); } }; b.append(i); setTimeout(() => { i.focus(); i.select(); }, 60);
}, [['Bekor', null], [o.ok || 'Tayyor', () => $('#answer').value, 'go']]);
const sure = (title, note, ok) => dialog(title, b => b.append(make('p', { textContent: note })), [['Bekor', null], [ok, true, 'red']]);
const password = again => ask(again ? 'Parol noto\'g\'ri, qayta kiriting' : 'PDF paroli', '', { type: 'password', ok: 'Ochish' });
function menu(at, list) {
  const m = $('#menu'); m.replaceChildren(...list.filter(Boolean).map(([i, t, f, c]) => { const b = make('button', { className: c || '', onclick: () => { m.hidden = true; f(); } }); b.innerHTML = icon(i, 20); b.append(t); return b; }));
  m.hidden = false; const r = at.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
  m.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + 'px'; m.style.top = Math.max(8, r.bottom + h + 8 > innerHeight ? r.top - h - 4 : r.bottom + 4) + 'px';
}
addEventListener('pointerdown', e => { if (!$('#menu').hidden && !e.target.closest('#menu')) $('#menu').hidden = true; }, true);

function cloud(s) {
  const n = s.mode === 'waiting' ? ['Ulanmoqda…', 0] : s.mode === 'local' ? [s.error ? 'Bulutsiz: faqat shu qurilmada' : 'Shu qurilmada', s.error] : s.busy ? ['Saqlanmoqda…', 0] : S.unsent() ? [s.error === 'quota_exceeded' ? 'Bulutda joy tugadi' : s.error === 'revoked' ? 'Sahifani yangilang' : 'Internet kutilmoqda', 1] : ['Saqlandi', 0];
  for (const b of $$('.cloud')) { b.innerHTML = icon('cloud', 18); b.append(n[0]); b.classList.toggle('bad', !!n[1]); }
}
S.onStatus(cloud);
for (const b of $$('.cloud')) b.onclick = async () => {
  const u = await S.usage(), mb = v => Math.round(v / 1048576) + ' MB';
  dialog('Saqlash', d => d.append(make('p', { textContent: S.status.mode === 'cloud' ? 'Fayl va chizmalar Claude akkauntingizdagi shu ilovada saqlanadi. Boshqa qurilmada ochsangiz ham ko\'rinadi.' : 'Hozir hammasi faqat shu brauzerda saqlanmoqda. Brauzer ma\'lumotlari tozalansa, ular ham o\'chadi.' }), ...(u ? [make('p', { textContent: `Fayllar joyi: ${mb(u.bytes)} / ${mb(u.maxBytes)}` })] : []), ...(S.unsent() ? [make('p', { textContent: `Hali yuborilmagan o'zgarishlar: ${S.unsent()}` })] : [])));
};

// The start page

let docs = [], folders = [], here = null, bin = false;
const DAY = 864e5;
async function shelf(fetch = true) {
  if (fetch) {
    const all = await S.list('');
    docs = all.filter(([, d]) => d?.t === 'doc').map(([id, d]) => ({ id: id.slice(2), ...d, ...(isOpen(id.slice(2))?.data || {}) })).sort((a, b) => b.opened - a.opened);
    folders = all.filter(([, d]) => d?.t === 'folder').map(([id, d]) => ({ id: id.slice(2), ...d })).sort((a, b) => a.name.localeCompare(b.name));
  }
  if (here && !folders.some(f => f.id === here)) here = null;
  const box = $('#shelf'), line = [], gone = docs.filter(d => d.gone);
  for (let f = folders.find(f => f.id === here); f; f = folders.find(g => g.id === f.parent)) { line.unshift(f); if (line.length > 20) break; }
  const go = (id, b) => () => { here = id; bin = b; shelf(false); };
  $('#crumbs').replaceChildren(...[['Hujjatlar', go(null, false), !here && !bin], ...line.map(f => [f.name, go(f.id, false), f.id === here && !bin]), ...(bin ? [['Savat', () => { }, true]] : [])].flatMap(([t, f, on], n) => [...(n ? ['›'] : []), make('button', { textContent: t, onclick: f, className: on ? 'here' : '' })]), make('span', { className: 'grow' }), ...(gone.length && !bin ? [make('button', { textContent: `Savat (${gone.length})`, onclick: go(here, true) })] : []));
  box.replaceChildren();
  if (bin) { if (!gone.length) { bin = false; return shelf(false); } box.append(...gone.map(card)); return; }
  const inside = folders.filter(f => (f.parent || null) === here), list = docs.filter(d => !d.gone && (d.folder && folders.some(f => f.id === d.folder) ? d.folder : null) === here);
  box.append(...inside.map(f => {
    const n = docs.filter(d => !d.gone && d.folder === f.id).length + folders.filter(g => g.parent === f.id).length, c = make('button', { className: 'card', onclick: go(f.id, false) }, make('span', { className: 'face', innerHTML: icon('folder', 48) }), make('b', { textContent: f.name }), make('small', { textContent: `${n} ta` }));
    return slot('fold', c, b => menu(b, [['edit', 'Nomini o\'zgartirish', async () => { const t = (await ask('Papka nomi', f.name))?.trim(); if (t) { await saveFolder(f, { name: t }); } }], ['folder', 'Ko\'chirish', async () => { const to = await where(f.id); if (to !== undefined) await saveFolder(f, { parent: to }); }], ['trash', 'Papkani o\'chirish', () => dropFolder(f), 'red']]));
  }), ...list.map(card));
  if (!inside.length && !list.length) box.append(make('div', { className: 'empty' }, make('b', { textContent: here ? 'Papka bo\'sh' : 'Hali hujjat yo\'q' }), here ? 'Yuqoridan fayl oching yoki daftar yarating, u shu papkaga tushadi.' : 'PDF kitob, test yoki rasmni oching va Pencil bilan ustiga yozing.'));
}
/** A folder goes with everything in it: its documents into the bin, the folders inside it for good. */
async function dropFolder(f) {
  const all = [f];
  for (const g of all) all.push(...folders.filter(h => h.parent === g.id && !all.includes(h)));
  const inside = docs.filter(d => !d.gone && all.some(g => g.id === d.folder)), n = all.length - 1;
  const what = [n && `${n} ta papka`, inside.length && `${inside.length} ta hujjat`].filter(Boolean).join(' va ');
  if (!await sure(`“${f.name}” o'chirilsinmi?`, what ? `Ichidagi ${what} ham o'chadi.${inside.length ? ' Hujjatlar 30 kun Savatda turadi.' : ''}` : 'Papka bo\'sh.', 'O\'chirish')) return;
  const now = Date.now();
  for (const d of inside) await change(d, { gone: now });
  for (const g of all.reverse()) await S.del('f_' + g.id);
  await shelf();
  toast('Papka o\'chirildi', 'Qaytarish', async () => {
    for (const { id, ...v } of all) await S.set('f_' + id, v);
    for (const d of inside) await change(d, { gone: null });
    shelf();
  });
}
const saveFolder = async (f, v) => { const { id, ...d } = f; await S.set('f_' + id, { ...d, ...v }); shelf(); };
const slot = (c, card, f) => { const b = make('button', { className: 'ib', ariaLabel: 'Amallar', innerHTML: icon('more', 20) }); b.onclick = () => f(b); return make('div', { className: 'slot ' + c }, card, b); };
async function change(d, v) {
  const o = isOpen(d.id); if (o) { Object.assign(o.data, v); await o.saveNow(); return; }
  const data = await S.get('d_' + d.id); if (data) await S.set('d_' + d.id, { ...data, ...v });
}
function card(d) {
  const face = make('span', { className: 'face' });
  if (/^data:image\/jpeg/.test(d.thumb || '')) face.append(make('img', { src: d.thumb, alt: '' })); else face.innerHTML = icon('file', 46);
  const when = new Date(d.opened), day = when.toDateString() === new Date().toDateString() ? when.toTimeString().slice(0, 5) : `${when.getDate()}.${String(when.getMonth() + 1).padStart(2, '0')}`;
  const c = make('button', { className: 'card', onclick: () => d.gone ? toast('Avval savatdan qaytaring') : openDoc(d.id) }, face, make('b', { textContent: d.title }), make('small', { textContent: `${day}, ${d.pages.length} sahifa` }));
  return slot('', c, b => menu(b, d.gone ? [['undo', 'Savatdan qaytarish', async () => { await change(d, { gone: null }); shelf(); }], ['trash', 'Butunlay o\'chirish', async () => { if (await sure('Butunlay o\'chirilsinmi?', `“${d.title}” va undagi chizmalar qaytmaydi.`, 'O\'chirish')) { await purge(d); shelf(); } }, 'red']] : [
    ['split', 'O\'ngga ochish (faqat men)', () => openDoc(d.id, 'R')],
    ['edit', 'Nomini o\'zgartirish', async () => { const t = (await ask('Hujjat nomi', d.title))?.trim(); if (t) { await change(d, { title: t }); shelf(); } }],
    ['folder', 'Papkaga ko\'chirish', async () => { const to = await where(); if (to !== undefined) { await change(d, { folder: to }); shelf(); } }],
    ['share', 'PDF qilib saqlash', () => save(d.id)],
    ['trash', 'O\'chirish', async () => { await change(d, { gone: Date.now() }); await shelf(); toast('Savatga olindi', 'Qaytarish', async () => { await change(d, { gone: null }); shelf(); }); }, 'red']]));
}
async function purge(d) {
  for (const p of d.pages) for (let n = 0; n < (p.ink || 0); n++) await S.del(`d_${d.id}/ink/${p.id}~${n}`);
  for (const [k, f] of Object.entries(d.files || {})) await S.dropFile(k, f.asset);
  await S.del('d_' + d.id);
}
/** Asks for a folder; undefined: nothing chosen, null: the start page. */
async function where(not) {
  const under = f => { for (let n = 0; f && n < 30; n++, f = folders.find(g => g.id === f.parent)) if (f.id === not) return true; return false; };
  const v = await dialog('Qaysi papkaga?', (b, end) => b.append(make('div', { className: 'list' }, ...[{ id: '', name: 'Hujjatlar' }, ...folders.filter(f => !under(f))].map(f => { const x = make('button', { onclick: () => end({ id: f.id || null }) }); x.innerHTML = icon(f.id ? 'folder' : 'home'); x.append(f.name); return x; }))), [['Bekor', null]]);
  return v ? v.id : undefined;
}
function paper() {
  return dialog('Qanday qog\'oz?', (b, end) => b.append(make('div', { className: 'papers' }, ...Object.entries(PAPERS).map(([k, t]) => { const c = make('canvas', { width: 200, height: 280 }), g = c.getContext('2d'); g.scale(200 / 330, 200 / 330); drawPaper(g, k, 330, 462); return make('button', { onclick: () => end(k) }, c, t); }))), [['Bekor', null]]);
}
async function bring(files, half) {
  let last = null;
  for (const f of files) try {
    toast(`Ochilmoqda: ${f.name}`, null, null, true);
    last = await take(f, here, password, t => toast(t, null, null, true)); quiet();
  } catch (e) {
    console.warn(e);
    const c = e?.code, n = e?.name;
    await dialog('Fayl ochilmadi', b => b.append(make('p', { textContent: c === 'kind' ? `“${f.name}” PDF yoki rasm emas. Word yoki PowerPoint faylini avval PDF qilib saqlang: Mac'dagi DNotes yoki Word'da “PDF eksport”.` : c === 'bigpage' ? 'Bu PDF ichida bitta sahifaning o\'zi 30 MB dan katta.' : n === 'EncryptedPDFError' ? 'Bu katta PDF parol bilan himoyalangan, uni bo\'laklab saqlab bo\'lmaydi.' : n === 'PasswordException' || /destroyed/.test(e?.message) ? 'Parolsiz bu PDF ochilmaydi.' : `“${f.name}” o'qilmadi. Fayl buzilgan bo'lishi mumkin.` })));
    quiet();
  }
  await shelf();
  if (last && (files.length === 1 || half)) openDoc(last, half);
  if (files.length > 1) for (const d of docs.filter(d => Object.values(d.files || {}).some(f => !f.asset))) Doc.load(d.id, password).then(async o => { if (!o) return; await o.uploadFiles(failed); if (!o.data.thumb) await o.cover(); o.close(); shelf(); });
}
const failed = e => { console.warn(e); toast(e?.code === 'quota_or_state' ? 'Bulutda joy tugadi: savatdagi eski fayllarni o\'chiring' : e?.code === 'too_large' ? 'Fayl bulut uchun katta, faqat shu qurilmada qoldi' : 'Fayl hali bulutga chiqmadi, keyinroq qayta uriniladi'); };

// Two halves

const app = {
  tool: () => set.tool, color: t => set.colors[group(t)] || '#E5322D', width: t => set.widths[group(t)] || 3, accent: () => set.tint, fingers: () => set.finger, wholePage: () => set.whole,
  who: () => presenting ? 'students' : 'teacher', foot: () => !presenting && set.dock === 'bottom' ? 92 : 0,
  active(p) { if (active !== p && p.doc) { active = p; bar(); thumbs(); } }, ring: (x, y) => ring(x, y), say: toast,
  penSeen() { if (!set.pen) { set.pen = true; set.finger = false; keep(); } },
  undo(p, back) { step(p, back); }, picked, failed: () => { },
  tick(p, what, page) {
    if (what === 'move') { if (p === active) { count(); if (p.sel) picked(p); } return; }
    if (what === 'undo' || what === 'stroke') bar(); if (what === 'pages') { bar(); thumbs(); }
    if (what === 'ink' || what === 'stroke') freshen(p, page);
  }
};
let presenting = false;
const left = new Pane($('#L .pane'), app), right = new Pane($('#R .pane'), app);
let active = left;
const step = (p, back) => { const page = p.doc?.step(back); if (page) { const n = p.doc.pages.findIndex(q => q.id === page), c = p.current; if (n >= 0 && Math.abs(n - c) > 1) p.go(n, true); } else if (page === null) toast(back ? 'Bekor qiladigan narsa yo\'q' : 'Qaytaradigan narsa yo\'q'); };

async function openDoc(id, side) {
  const d = await Doc.load(id, password); if (!d) { toast('Hujjat topilmadi'); return shelf(); }
  $('#home').hidden = true; $('#desk').hidden = false;
  const p = side === 'R' ? right : left;
  $('#desk').classList.toggle('two', side === 'R' || !!right.doc);
  if (p.doc !== d) await p.show(d);
  if (!left.doc) { await left.show(d); }
  active = p; d.data.opened = Date.now(); d.saveSoon(); layout(); bar(); thumbs(); remember();
  d.uploadFiles(failed); if (!d.data.thumb) d.cover();
}
function layout() { $('#L').style.flexGrow = right.doc ? set.split : 1; $('#R').style.flexGrow = 1 - set.split; }
const remember = () => { try { sessionStorage.setItem('dnotes', JSON.stringify(where2())); } catch { } };
const where2 = () => ({ l: left.doc?.id, r: right.doc?.id, p: presenting });
function unsplit() { right.drop(); $('#desk').classList.remove('two'); active = left; layout(); bar(); thumbs(); remember(); }
async function goHome() { if (presenting) show(false); left.drop(); right.drop(); $('#desk').classList.remove('two'); $('#desk').hidden = true; $('#home').hidden = false; remember(); $('#picked').hidden = true; await shelf(); }
async function split() {
  if (right.doc) return unsplit();
  const v = await dialog('O\'ngda nima ochilsin?', (b, end) => { b.append(make('p', { textContent: 'O\'ng tomon faqat siz uchun: “Taqdimot” bosilganda u ko\'rinmaydi.' }), make('div', { className: 'list' }, ...[['open', 'Fayl tanlash…', 'pick'], ['copy', 'Shu hujjatning o\'zi', left.doc.id], ...docs.filter(d => !d.gone && d.id !== left.doc.id).slice(0, 40).map(d => ['file', d.title, d.id])].map(([i, t, id]) => { const x = make('button', { onclick: () => end(id) }); x.innerHTML = icon(i); x.append(t); return x; }))); }, [['Bekor', null]]);
  if (v === 'pick') { pickHalf = 'R'; $('#pick').click(); } else if (v) openDoc(v, 'R');
}
async function swap() { const a = left.doc, b = right.doc; if (!b || a === b) return; if (!await dialog('O\'rni almashsinmi?', d => d.append(make('p', { textContent: `“${b.data.title}” chapga o'tadi va uni o'quvchilar ko'radi.` })), [['Bekor', null], ['Almashtirish', true, 'go']])) return; a.views.add(app); b.views.add(app); right.drop(); left.drop(); a.views.delete(app); b.views.delete(app); await left.show(b); await right.show(a); active = left; bar(); thumbs(); remember(); }
app.changed = () => { };
{ // The line between the halves
  const g = $('#grip'); let on = false;
  g.onpointerdown = e => { on = true; g.setPointerCapture(e.pointerId); };
  g.onpointermove = e => { if (!on) return; const r = $('#halves').getBoundingClientRect(); set.split = Math.min(.8, Math.max(.2, (e.clientX - r.left) / r.width)); layout(); };
  g.onpointerup = g.onpointercancel = () => { on = false; keep(); };
}
function show(on) {
  if (on && right.doc) right.endText();
  presenting = on; document.body.classList.toggle('present', on); if (on) { active = left; ringOff(); } dock(); picked(left); requestAnimationFrame(() => { left.repaint(); right.doc && right.repaint(); }); remember();
}

// The bar at the top and the pages at the side

function count() { const p = active; if (p.doc) { const n = p.current, t = `${n + 1} / ${p.doc.pages.length}`; if ($('#count').textContent !== t) { $('#count').textContent = t; mark(); } } }
function bar() {
  const d = active.doc; if (!d) return;
  $('#title').textContent = d.data.title; $('[data-do=undo]').disabled = !d.undoStack.length; $('[data-do=redo]').disabled = !d.redoStack.length;
  $('#bar [data-do=split]').classList.toggle('on', !!right.doc); $('#bar [data-do=side]').classList.toggle('on', set.side);
  for (const [p, s] of [[left, '#L'], [right, '#R']]) $(s + ' h2 span').textContent = p.doc?.data.title || '';
  count();
}
let look = null;
function thumbs() {
  const box = $('#thumbs'); box.hidden = !set.side; look?.disconnect(); if (!set.side || !active.doc) { box.replaceChildren(); return; }
  const d = active.doc, p = active;
  look = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { look.unobserve(e.target); paintThumb(d, e.target); } }, { root: box, rootMargin: '300px' });
  box.replaceChildren(...d.pages.map((q, n) => {
    const s = make('span'); s.style.aspectRatio = `${q.w}/${q.h}`;
    const b = make('button', { className: 't', onclick: () => p.go(n, true) }, s, String(n + 1)); b.dataset.p = q.id; look.observe(b); return b;
  }));
  mark(true);
}
let thumbQueue = Promise.resolve();
function paintThumb(d, b) { thumbQueue = thumbQueue.then(async () => { if (!b.isConnected) return; const q = d.page(b.dataset.p); if (!q) return; try { const c = await d.thumb(q, 122, Math.min(2, devicePixelRatio)); b.firstChild.replaceChildren(c); } catch { } }); }
const late = new Map();
function freshen(p, page) { if (!set.side || p.doc !== active.doc) return; clearTimeout(late.get(page)); late.set(page, setTimeout(() => { late.delete(page); const b = $(`#thumbs [data-p="${page}"]`); if (b?.firstChild.firstChild && active.doc) paintThumb(active.doc, b); }, 1200)); }
function mark(now) {
  if (!set.side || !active.doc) return; const id = active.page?.id, box = $('#thumbs'), b = $(`#thumbs [data-p="${id}"]`); if (!b) return;
  $('#thumbs .on')?.classList.remove('on'); b.classList.add('on'); $('#thumbs .do')?.remove();
  const acts = make('div', { className: 'do' }, ...[['plus', 'Sahifa qo\'shish', addPage], ['more', 'Amallar', x => menu(x, pageMenu())]].map(([i, t, f]) => { const x = make('button', { className: 'ib', ariaLabel: t, innerHTML: icon(i, 20) }); x.onclick = () => f(x); return x; })); b.after(acts);
  const r = b.getBoundingClientRect(), o = box.getBoundingClientRect(); if (now || r.top < o.top || r.bottom > o.bottom - 60) box.scrollTop += r.top - o.top - 80;
}
async function addPage() { const k = await paper(), p = active; if (!k) return; const n = p.current, q = p.page, l = [...p.doc.pages]; l.splice(n + 1, 0, { id: uid(), paper: k, w: q?.w || A4[0], h: q?.h || A4[1] }); p.doc.setPages(l); p.go(n + 1, true); }
function pageMenu() {
  const p = active, n = p.current, l = p.doc.pages, go = m => { const k = [...l], [x] = k.splice(n, 1); k.splice(m, 0, x); p.doc.setPages(k); p.go(m); };
  return [n > 0 && ['back', 'Yuqoriga surish', () => go(n - 1)], n < l.length - 1 && ['next', 'Pastga surish', () => go(n + 1)], ['eraser', 'Chizmalarni tozalash', clear], l.length > 1 && ['trash', 'Sahifani o\'chirish', () => { p.doc.setPages(l.filter((_, k) => k !== n)); toast('Sahifa o\'chirildi', 'Qaytarish', () => step(p, true)); }, 'red']];
}
function clear() { const p = active, q = p.page; if (!p.doc?.ready(q.id) || !p.doc.items(q.id).length) return; p.doc.setItems(q.id, []); toast('Sahifa tozalandi', 'Qaytarish', () => step(p, true)); }

// Tools: the bar and the ring

const SHAPES = ['line', 'arrow', 'rect', 'ellipse'];
function use(t) { set.tool = t; if (SHAPES.includes(t)) set.shape = t; for (const p of [left, right]) { p.endText(); if (t !== 'select' && p.sel) { p.sel = null; p.redraw(); } } picked(active); keep(); dock(); }
function paintWith(c) { let g = group(set.tool); if (set.tool === 'select' && active.sel) { active.change(i => [i.kind === 'cover' ? i : { ...i, color: c }]); return; } if (!g) { use('pen'); g = 'ink'; } set.colors[g] = c; keep(); dock(); }
function wide(w) { const g = group(set.tool) || 'ink', [a, b] = RANGE[g]; set.widths[g] = Math.min(b, Math.max(a, w)); keep(); }
const palette = () => set.tool === 'marker' ? MARK : INK;
function dots(f) {
  const now = set.colors[group(set.tool)], list = palette();
  return [...list.map((c, n) => { const b = make('button', { className: 'dot' + (c === now ? ' on' : ''), ariaLabel: list === INK ? COLORS[n] : 'Marker rangi ' + (n + 1), onclick: () => { paintWith(c); f?.(); } }, make('i')); b.style.setProperty('--c', c); return b; }),
  make('button', { className: 'dot any' + (now && !list.includes(now) ? ' on' : ''), ariaLabel: 'Boshqa rang', onclick: () => { const i = $('#anycolor'); i.value = now || '#E5322D'; i.oninput = () => paintWith(i.value.toUpperCase()); i.click(); f?.(); } }, make('i'))];
}
function slider(label) { const g = group(set.tool), [a, b] = RANGE[g], i = make('input', { type: 'range', min: a, max: b, value: set.widths[g], ariaLabel: 'Qalinligi' }); i.oninput = () => { wide(+i.value); label.textContent = i.value; }; return i; }
function dock() {
  const d = $('#dock'), on = set.dock !== 'off'; d.hidden = !on || presenting; $('#ball').hidden = on && !presenting; d.className = set.dock; document.body.classList.toggle('hand', set.tool === 'hand');
  if (!on) return;
  const ib = (t, f = () => use(t), i = t) => make('button', { className: 'ib' + (set.tool === t ? ' on' : ''), ariaLabel: NAMES[t] || t, onclick: f, innerHTML: icon(i) }), sep = () => make('span', { className: 'sep' });
  const art = (t, tool, c) => make('button', { className: 'art' + (set.tool === tool ? ' on' : ''), ariaLabel: NAMES[tool], onclick: () => use(tool) }, make('img', { src: upright(t, c), alt: '', draggable: false }));
  const g = group(set.tool), kids = [make('span', { className: 'hold' }), make('div', { className: 'set' }, ib('hand'), ib('select'), sep(), art('pen', 'pen', set.colors.ink), art('marker', 'marker', set.colors.marker), art('eraser', 'eraser', '#F59AA5'), art('shape', set.shape, set.colors.ink)), ];
  const s = make('button', { className: 'ib', ariaLabel: 'Shakl tanlash', innerHTML: icon(set.shape, 18) }); s.onclick = () => menu(s, SHAPES.map(t => [t, NAMES[t], () => use(t)]));
  kids[1].append(s, ib('text'), ib('cover'), art('laser', 'laser', '#FF2A1F'));
  if (g) { const n = make('span', { textContent: set.widths[g] }); kids.push(make('div', { className: 'set cols' }, sep(), ...dots(), make('label', { className: 'wide' }, slider(n), n))); }
  const x = make('button', { className: 'ib', ariaLabel: 'Panelni yig\'ish', innerHTML: icon('close', 18), onclick: () => { set.dock = 'off'; keep(); dock(); toast('Asboblar halqada: Pencil\'ni bosib turing'); } });
  d.replaceChildren(...kids, sep(), x);
  const h = kids[0]; h.onpointerdown = e => {
    h.setPointerCapture(e.pointerId); const x0 = e.clientX, y0 = e.clientY, base = getComputedStyle(d).transform; d.classList.add('drag');
    h.onpointermove = e => { d.style.transform = `translate(${e.clientX - x0}px,${e.clientY - y0}px) ${base === 'none' ? '' : base}`; };
    h.onpointerup = h.onpointercancel = e => { h.onpointermove = h.onpointerup = h.onpointercancel = null; d.style.transform = ''; d.classList.remove('drag'); if (Math.hypot(e.clientX - x0, e.clientY - y0) < 20) return; const m = { left: e.clientX, right: innerWidth - e.clientX, top: e.clientY, bottom: innerHeight - e.clientY }; set.dock = Object.keys(m).reduce((a, b) => m[a] <= m[b] ? a : b); keep(); dock(); for (const p of [left, right]) if (p.doc) { p.clamp(); p.place(); } };
  };
}
const AROUND = ['pen', 'marker', 'eraser', 'line', 'arrow', 'rect', 'ellipse', 'text', 'cover', 'laser', 'hand', 'select'];
function ringOff() { $('#ringwrap').hidden = true; }
function ring(x, y) {
  if (!active.doc) return;
  const r = $('#ring'), m = 182; r.style.left = Math.min(Math.max(x, m), Math.max(m, innerWidth - m)) + 'px'; r.style.top = Math.min(Math.max(y, m), Math.max(m, innerHeight - m)) + 'px';
  const draw = () => {
    const at = (b, n, all, d) => { const a = n / all * 2 * Math.PI - Math.PI / 2; b.style.left = 176 + Math.cos(a) * d + 'px'; b.style.top = 176 + Math.sin(a) * d + 'px'; return b; };
    const list = dots(ringOff), mid = make('div', { className: 'mid' }), ib = (i, t, f, off) => make('button', { className: 'ib', ariaLabel: t, innerHTML: icon(i, 20), onclick: f, disabled: !!off }), d = active.doc;
    mid.append(make('div', {}, ib('undo', 'Bekor qilish', () => { step(active, true); draw(); }, !d.undoStack.length), ib('redo', 'Qaytarish', () => { step(active, false); draw(); }, !d.redoStack.length), ib('trash', 'Sahifani tozalash', () => { ringOff(); clear(); })));
    if (group(set.tool)) { const n = make('span', { textContent: set.widths[group(set.tool)] }); mid.append(make('div', {}, slider(n)), n); }
    mid.append(make('div', {}, ib('back', 'Oldingi sahifa', () => { active.go(active.current - 1); draw(); }, !active.current), make('span', { textContent: `${active.current + 1}/${d.pages.length}` }), ib('next', 'Keyingi sahifa', () => { active.go(active.current + 1); draw(); }, active.current >= d.pages.length - 1)));
    r.replaceChildren(...AROUND.map((t, n) => at(make('button', { className: set.tool === t ? 'on' : '', ariaLabel: NAMES[t], innerHTML: icon(t), onclick: () => { use(t); ringOff(); } }), n, AROUND.length, 145)), ...list.map((b, n) => at(b, n, list.length, 95)), mid);
  };
  draw(); $('#ringwrap').hidden = false;
}
$('#ringwrap').addEventListener('pointerdown', e => { if (e.target.id === 'ringwrap') { e.preventDefault(); ringOff(); } });

function picked(p) {
  const k = $('#picked'), b = p.sel && p.selBox(); k.hidden = !b; if (!b) return;
  if (!k.firstChild) for (const [i, t, f] of [['copy', 'Nusxalash', () => active.copySel()], ['trash', 'O\'chirish', () => active.removeSel()]]) k.append(make('button', { className: 'ib', ariaLabel: t, innerHTML: icon(i), onclick: f }));
  const r = p.stage.getBoundingClientRect(), o = $('#desk').getBoundingClientRect(); k.style.left = Math.min(r.right - 60, Math.max(r.left + 60, r.left + b[0] + b[2] / 2)) - o.left + 'px'; k.style.top = Math.max(r.top + 56, Math.min(r.bottom - 10, r.top + b[1] - 14)) - o.top + 'px';
}

// Everything else

async function save(id) {
  const d = await Doc.load(id, password); if (!d) return; const dl = await window.claude?.use?.('downloads').catch(() => null);
  try {
    toast('PDF tayyorlanmoqda…', null, null, true); d.flush(); const b = await exportPDF(d, t => toast(t, null, null, true)); quiet();
    const name = d.data.title.replace(/[\/\\:*?"<>|]/g, ' ').trim() + '.pdf';
    // The browser lets a file be saved only from a press.
    if (await dialog('PDF tayyor', x => x.append(make('p', { textContent: `${name}, ${(b.size / 1048576).toFixed(1)} MB. Yopilgan javoblar ochiq holda chiqadi.` })), [['Bekor', null], ['Saqlash', true, 'go']])) {
      if (dl) await dl.save({ filename: name, data: b }); else { const a = make('a', { href: URL.createObjectURL(b), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
    }
  } catch (e) { quiet(); if (e?.code !== 'declined') { console.warn(e); toast(/crypt/i.test(e?.name + e?.message) ? 'Parolli PDFni qayta saqlab bo\'lmaydi' : 'PDF saqlanmadi'); } }
  if (!d.views.size) d.close();
}
function settings() {
  const row = (t, s, ...k) => make('div', { className: 'row' }, make('span', {}, t, ...(s ? [make('small', { textContent: s })] : [])), ...k);
  const seg = (key, list, f) => { const b = make('div', { className: 'seg' }); const draw = () => b.replaceChildren(...list.map(([v, t]) => make('button', { textContent: t, className: set[key] === v ? 'on' : '', onclick: () => { set[key] = v; keep(); draw(); f?.(); } }))); draw(); return b; };
  dialog('Sozlamalar', b => {
    const t = make('div', { className: 'tints' }), draw = () => t.replaceChildren(...TINTS.map((c, n) => { const x = make('button', { className: 'dot' + (set.tint === c ? ' on' : ''), ariaLabel: 'Rang ' + (n + 1), onclick: () => { set.tint = c; keep(); dress(); draw(); } }, make('i')); x.style.setProperty('--c', c); return x; })); draw();
    const fit = () => { for (const p of [left, right]) if (p.doc) p.setFit(); };
    b.append(row('Barmoq', 'Pencil bo\'lmasa, barmoq bilan ham chizsa bo\'ladi', seg('finger', [[false, 'Suradi'], [true, 'Chizadi']])), row('Sahifa', '', seg('whole', [[false, 'Eniga to\'la'], [true, 'Butun']], fit)), row('Asboblar paneli', 'Halqada hammasi bor', seg('dock', [['bottom', 'Bor'], ['off', 'Yo\'q']], () => { dock(); fit(); })), row('Ko\'rinish', '', seg('look', [['auto', 'Avto'], ['light', 'Kun'], ['dark', 'Tun']], dress)), row('Rang', '', t),
      make('div', { className: 'row' }, make('small', { innerHTML: '<b>Qo\'l ishoralari.</b> Pencil yoki barmoqni bosib turish: halqa. Ikki barmoq bilan tegish: bekor qilish. Uch barmoq: qaytarish. Chimchilash: kattalashtirish. Yopilgan javobga barmoq bilan tegish: ochish.' })));
  });
}
let pickHalf = null;
const acts = {
  settings, home: goHome, split, unsplit, swap, present: () => show(true), endshow: () => show(false), undo: () => step(active, true), redo: () => step(active, false),
  open: () => { pickHalf = null; $('#pick').click(); },
  async blank() { const k = await paper(); if (k) { const d = new Date(); openDoc(await blank(`Daftar ${d.getDate()}.${String(d.getMonth() + 1).padStart(2, '0')}`, here, k)); } },
  async folder() { const t = (await ask('Yangi papka', '', { ok: 'Yaratish' }))?.trim(); if (t) { await S.set('f_' + uid(), { t: 'folder', name: t, parent: here }); bin = false; shelf(); } },
  side() { set.side = !set.side; keep(); bar(); thumbs(); },
  async rename() { const d = active.doc, t = (await ask('Hujjat nomi', d.data.title))?.trim(); if (t) { d.data.title = t; d.saveSoon(); bar(); } },
  async goto() { const n = parseInt(await ask('Qaysi sahifaga?', String(active.current + 1), { type: 'number', ok: 'O\'tish', note: `1 dan ${active.doc.pages.length} gacha` })); if (n) active.go(n - 1); },
  export: () => save(active.doc.id), ball: () => ring(innerWidth / 2, innerHeight / 2)
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) acts[b.dataset.do]?.(b); });
$('#pick').onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) bring(f, pickHalf); };
for (const t of ['dragover', 'drop']) addEventListener(t, e => { e.preventDefault(); if (t === 'drop' && e.dataTransfer?.files.length) bring([...e.dataTransfer.files], left.doc ? 'R' : null); });
addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA/.test(e.target.tagName) || !left.doc || $('#box').open) return; const k = e.key.toLowerCase();
  if ((e.metaKey || e.ctrlKey) && k === 'z') { e.preventDefault(); step(active, !e.shiftKey); } else if (k === 'arrowright' || k === 'pagedown') active.go(active.current + 1, true); else if (k === 'arrowleft' || k === 'pageup') active.go(active.current - 1, true); else if (k === 'escape') { if (!$('#ringwrap').hidden) ringOff(); else if (presenting) show(false); } else if ((k === 'backspace' || k === 'delete') && active.sel) active.removeSel();
});
for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, e => e.preventDefault());
const leave = () => { for (const p of [left, right]) if (p.doc) { p.endText(); p.sit(); p.doc.flush(); } };
addEventListener('pagehide', leave); document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });

dress(); dock(); cloud(S.status); $('#shelf').append(make('p', { className: 'empty', textContent: 'Hujjatlar yuklanmoqda…' }));
const hot = window.claude?.hot; hot?.snapshot?.(() => { leave(); return where2(); });
async function start(was) {
  await S.init(); await shelf();
  S.connected?.then(ok => { if (ok && !left.doc) shelf(); });
  try { was = was?.l ? was : JSON.parse(sessionStorage.getItem('dnotes') || 'null'); } catch { }
  if (was?.l && docs.some(d => d.id === was.l && !d.gone)) { if (was.p) document.body.classList.add('present'); await openDoc(was.l); if (was.r && docs.some(d => d.id === was.r && !d.gone)) { await openDoc(was.r, 'R'); active = left; bar(); thumbs(); } if (was.p) show(true); } else document.body.classList.remove('present');
  // Files that never reached the cloud, and what has lain in the bin for a month.
  for (const d of docs) { if (d.gone && Date.now() - d.gone > 30 * DAY) await purge(d); else if (S.status.mode === 'cloud' && Object.values(d.files || {}).some(f => !f.asset) && !isOpen(d.id)) { const o = await Doc.load(d.id, password); await o?.uploadFiles(failed); o?.close(); } }
}
hot?.ready ? hot.ready(start) : start(hot?.data);
window.dnotes = { left, right, S, set };
