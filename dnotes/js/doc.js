// An open document: its pages, what is drawn on them, undo, saving, and the PDF files behind it.
import * as S from './store.js';
import { uid, drawAll, tidy } from './ink.js';

let lib = null;
const packs = {};
const pack = n => packs[n] ||= fetch(`lib/${n}.json`).then(r => r.json()).catch(e => { delete packs[n]; throw e; });
/** Fonts, letter tables and picture decoders that a PDF may need, taken from three files of the page. */
class Data {
  async fetch({ kind, filename }) {
    const t = (await pack({ cMapUrl: 'cmaps', standardFontDataUrl: 'fonts', wasmUrl: 'wasm' }[kind]))[filename];
    if (!t) throw new Error('no ' + filename);
    return Uint8Array.from(atob(t), c => c.charCodeAt(0));
  }
}
export async function pdfjs() {
  if (!lib) { lib = await import('../lib/pdf.min.js'); lib.GlobalWorkerOptions.workerSrc = new URL('../lib/pdf.worker.min.js', import.meta.url).href; }
  return lib;
}
export async function openPDF(bytes, askPassword) {
  const l = await pdfjs();
  const t = l.getDocument({ data: new Uint8Array(bytes.slice(0)), BinaryDataFactory: Data, useWorkerFetch: false, cMapUrl: 'x/', cMapPacked: true, standardFontDataUrl: 'x/', wasmUrl: 'x/', isEvalSupported: false, enableXfa: false });
  t.onPassword = async (give, why) => { const p = askPassword ? await askPassword(why === 2) : null; p == null ? t.destroy() : give(p); };
  return t.promise;
}

export const PAPERS = { white: 'Oq', grid: 'Katakli', lines: 'Chiziqli', dark: 'Qora doska' };
export const A4 = [595, 842];
export function drawPaper(c, kind, w, h) {
  c.fillStyle = kind === 'dark' ? '#212B29' : '#fff'; c.fillRect(0, 0, w, h);
  c.strokeStyle = kind === 'grid' ? '#CFDDEE' : '#C9D8EA'; c.lineWidth = 0.7; c.beginPath();
  if (kind === 'grid') { for (let x = 20; x < w; x += 20) { c.moveTo(x, 0); c.lineTo(x, h); } for (let y = 20; y < h; y += 20) { c.moveTo(0, y); c.lineTo(w, y); } }
  if (kind === 'lines') for (let y = 60; y < h - 20; y += 26) { c.moveTo(0, y); c.lineTo(w, y); }
  c.stroke();
}

const openDocs = new Map();
export const isOpen = id => openDocs.get(id);

export class Doc {
  static async load(id, ask) {
    if (openDocs.has(id)) return openDocs.get(id);
    const data = await S.get('d_' + id);
    if (!data) return null;
    const d = new Doc(id, data, ask);
    openDocs.set(id, d);
    return d;
  }
  constructor(id, data, ask) {
    this.id = id; this.data = structuredClone(data); this.ask = ask;
    this.ink = new Map(); this.loading = new Map(); this.files = new Map(); this.views = new Set();
    this.undoStack = []; this.redoStack = []; this.timers = new Map();
  }
  get pages() { return this.data.pages; }
  page(id) { return this.data.pages.find(p => p.id === id); }
  tell(what, page) { for (const v of [...this.views]) v.changed(what, page, this); }
  close() { if (this.views.size) return; for (const [k] of this.timers) this.saveInk(k); this.saveNow(); openDocs.delete(this.id); for (const f of this.files.values()) f.then(p => p?.loadingTask?.destroy(), () => { }); this.files.clear(); }

  // Drawings

  items(page) { return this.ink.get(page) || []; }
  /** The drawings of a page must be here before anything can be added to them. */
  ready(page) { return this.ink.has(page); }
  loadInk(page) {
    if (this.ink.has(page)) return Promise.resolve();
    if (!this.loading.has(page)) this.loading.set(page, (async () => {
      const p = this.page(page), all = [];
      const parts = await Promise.all(Array.from({ length: p?.ink || 0 }, (_, n) => S.get(`d_${this.id}/ink/${page}~${n}`)));
      for (const d of parts) if (d?.items) try { all.push(...JSON.parse(d.items)); } catch { }
      if (parts.some(d => !d)) this.lost = true;
      this.ink.set(page, all); this.loading.delete(page);
      this.tell('ink', page);
    })());
    return this.loading.get(page);
  }
  put(page, items) { this.ink.set(page, items); this.tell('ink', page); this.saveInkSoon(page); }
  setItems(page, items, before = this.items(page)) {
    this.push({ page, before, after: items }); this.put(page, items);
  }
  setPages(pages) {
    const before = this.data.pages;
    this.push({ pages: true, before, after: pages }); this.data.pages = pages; this.tell('pages'); this.saveSoon();
  }
  push(c) { this.undoStack.push(c); if (this.undoStack.length > 300) this.undoStack.shift(); this.redoStack = []; this.tell('undo'); }
  step(back) {
    const c = (back ? this.undoStack : this.redoStack).pop();
    if (!c) return null;
    (back ? this.redoStack : this.undoStack).push(c);
    const v = back ? c.before : c.after;
    if (c.pages) {
      // Pages come back with as many parts of drawings as they have now.
      const now = new Map(this.data.pages.map(p => [p.id, p.ink]));
      this.data.pages = v.map(p => now.has(p.id) ? { ...p, ink: now.get(p.id) } : p); this.tell('pages'); this.saveSoon();
      for (const p of v) if (this.ink.get(p.id)?.length) this.saveInkSoon(p.id);
    } else if (this.page(c.page)) { this.put(c.page, v); }
    this.tell('undo');
    return c.page || null;
  }

  // Saving

  saveInkSoon(page) { clearTimeout(this.timers.get(page)); this.timers.set(page, setTimeout(() => this.saveInk(page), 900)); }
  saveInk(page) {
    clearTimeout(this.timers.get(page)); this.timers.delete(page);
    const p = this.page(page); if (!p || !this.ink.has(page)) return;
    // A document of the store holds 256 KB, so a full page is cut into parts.
    const parts = []; let now = [], size = 0;
    for (const i of this.ink.get(page)) {
      const t = JSON.stringify(tidy(i));
      if (now.length && size + t.length > 150000) { parts.push(now); now = []; size = 0; }
      now.push(t); size += t.length + 1;
    }
    if (now.length) parts.push(now);
    this.sent ||= new Map();
    parts.forEach((t, n) => { const k = `${page}~${n}`, s = `[${t.join(',')}]`; if (this.sent.get(k) !== s) { this.sent.set(k, s); S.set(`d_${this.id}/ink/${k}`, { items: s }); } });
    for (let n = parts.length; n < (p.ink || 0); n++) { this.sent.delete(`${page}~${n}`); S.del(`d_${this.id}/ink/${page}~${n}`); }
    if ((p.ink || 0) !== parts.length) { p.ink = parts.length; this.saveSoon(); }
    if (this.pages[0].id === page) this.cover();
  }
  saveSoon() { clearTimeout(this.timer); this.timer = setTimeout(() => this.saveNow(), 700); }
  saveNow() { clearTimeout(this.timer); this.timer = 0; return S.set('d_' + this.id, this.data); }
  flush() { for (const k of [...this.timers.keys()]) this.saveInk(k); if (this.timer) this.saveNow(); }

  // Pictures of pages

  file(key) {
    if (!this.files.has(key)) {
      const f = this.data.files[key];
      const p = (async () => {
        const b = await S.file(key, f.asset);
        if (!b) throw new Error('nofile');
        if (f.type === 'application/pdf') return openPDF(b, this.ask);
        return createImageBitmap(new Blob([b], { type: f.type }));
      })();
      p.catch(() => this.files.delete(key));
      this.files.set(key, p);
    }
    return this.files.get(key);
  }
  /** Draws the page without its ink: `k` pixels in a point, from the point ox, oy. `job.cancel` may stop it. */
  async base(p, canvas, k, ox = 0, oy = 0, job = {}) {
    const c = canvas.getContext('2d', { alpha: false });
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (!p.file) { c.setTransform(k, 0, 0, k, -ox * k, -oy * k); drawPaper(c, p.paper || 'white', p.w, p.h); return; }
    const f = await this.file(p.file);
    if (job.off) throw new Error('off');
    if (this.data.files[p.file].type !== 'application/pdf') { c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height); c.imageSmoothingQuality = 'high'; c.drawImage(f, -ox * k, -oy * k, p.w * k, p.h * k); return; }
    const page = await f.getPage(p.index + 1);
    if (job.off) throw new Error('off');
    const v = page.getViewport({ scale: k * p.w / page.getViewport({ scale: 1 }).width, offsetX: -ox * k, offsetY: -oy * k });
    const t = page.render({ canvas, canvasContext: c, viewport: v, background: '#fff' });
    job.cancel = () => t.cancel();
    await t.promise;
  }
  async thumb(p, width, dpr = 1) {
    const cv = document.createElement('canvas'), k = width * dpr / p.w;
    cv.width = Math.round(p.w * k); cv.height = Math.round(p.h * k);
    await Promise.all([this.base(p, cv, k), this.loadInk(p.id)]);
    const c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0);
    drawAll(c, this.items(p.id), { dark: isDark(p) });
    return cv;
  }
  /** The small picture on the start page. */
  async cover() {
    try { const cv = await this.thumb(this.pages[0], 200); this.data.thumb = cv.toDataURL('image/jpeg', 0.6); cv.width = 0; this.saveSoon(); } catch { }
  }
  /** Sends files that are still only on this device. */
  async uploadFiles(fail) {
    if (!S.canUpload()) return;
    for (const [k, f] of Object.entries(this.data.files)) if (!f.asset && !f.going) {
      Object.defineProperty(f, 'going', { value: true, configurable: true, enumerable: false });
      try { const id = await S.upload(k, f.type); if (id) { f.asset = id; await this.saveNow(); } } catch (e) { fail?.(e); }
      delete f.going;
    }
  }
}
export const isDark = p => !p.file && p.paper === 'dark';

// New documents

const save = async (title, folder, pages, files) => {
  const id = uid();
  await S.set('d_' + id, { t: 'doc', title, folder: folder || null, opened: Date.now(), created: Date.now(), pages, files, seat: null });
  return id;
};
export const blank = (title, folder, paper) => save(title, folder, [{ id: uid(), paper, w: A4[0], h: A4[1] }], {});

let plib = null;
export function pdfLib() {
  return plib ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lib/pdf-lib.min.js'; s.onload = () => ok(window.PDFLib); s.onerror = () => { plib = null; no(new Error('pdf-lib')); }; document.head.append(s); });
}
/** One file of the cloud holds 30 MB: a larger PDF is kept as several, cut between pages. */
async function split(bytes) {
  if (bytes.byteLength <= S.MAX) return [bytes];
  const { PDFDocument } = await pdfLib(), src = await PDFDocument.load(bytes, { updateMetadata: false });
  const cut = async (from, to) => {
    const d = await PDFDocument.create();
    for (const p of await d.copyPages(src, Array.from({ length: to - from }, (_, n) => from + n))) d.addPage(p);
    const b = await d.save();
    if (b.byteLength <= S.MAX) return [b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)];
    if (to - from < 2) throw Object.assign(new Error('big'), { code: 'bigpage' });
    const m = (from + to) >> 1;
    return [...await cut(from, m), ...await cut(m, to)];
  };
  const n = src.getPageCount(), step = Math.max(1, Math.floor(n / Math.ceil(bytes.byteLength / (S.MAX * 0.85)))), out = [];
  for (let k = 0; k < n; k += step) out.push(...await cut(k, Math.min(n, k + step)));
  return out;
}
export async function take(file, folder, ask, say = () => { }) {
  const name = file.name.replace(/\.[^.]+$/, '') || 'Hujjat', ext = (file.name.match(/\.([^.]+)$/)?.[1] || '').toLowerCase();
  const files = {}, pages = [];
  if (file.type === 'application/pdf' || ext === 'pdf') {
    if (file.size > S.MAX) say('Katta fayl bo\'laklanmoqda…');
    for (const b of await split(await file.arrayBuffer())) {
      const key = uid(), pdf = await openPDF(b, ask);
      files[key] = { type: 'application/pdf', asset: null };
      for (let n = 0; n < pdf.numPages; n++) {
        const v = (await pdf.getPage(n + 1)).getViewport({ scale: 1 });
        pages.push({ id: uid(), file: key, index: n, w: Math.round(v.width * 100) / 100, h: Math.round(v.height * 100) / 100 });
        if (n % 20 === 19) say(`Ochilmoqda: ${pages.length} sahifa`);
      }
      pdf.loadingTask.destroy();
      await S.keepFile(key, b);
    }
  } else if (file.type.startsWith('image/') || /^(png|jpe?g|gif|webp|heic)$/.test(ext)) {
    const im = await createImageBitmap(file), z = Math.min(1, 3000 / Math.max(im.width, im.height)), cv = document.createElement('canvas');
    cv.width = Math.round(im.width * z); cv.height = Math.round(im.height * z);
    const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.drawImage(im, 0, 0, cv.width, cv.height);
    const b = await (await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.9))).arrayBuffer(), key = uid();
    files[key] = { type: 'image/jpeg', asset: null };
    pages.push({ id: uid(), file: key, w: 595, h: Math.round(595 * cv.height / cv.width) });
    cv.width = 0;
    await S.keepFile(key, b);
  } else throw Object.assign(new Error('kind'), { code: 'kind' });
  return save(name, folder, pages, files);
}

/** The document as a PDF with everything drawn on it; the print of the original stays print. */
export async function exportPDF(doc, say = () => { }) {
  const { PDFDocument, BlendMode } = await pdfLib(), out = await PDFDocument.create(), src = {};
  let n = 0;
  for (const p of doc.pages) {
    await doc.loadInk(p.id);
    const f = p.file && doc.data.files[p.file];
    let page, turn = 0;
    if (f?.type === 'application/pdf') {
      src[p.file] ||= PDFDocument.load(await S.file(p.file, f.asset), { updateMetadata: false });
      const [c] = await out.copyPages(await src[p.file], [p.index]);
      page = out.addPage(c); turn = ((page.getRotation().angle % 360) + 360) % 360;
    } else {
      page = out.addPage([p.w, p.h]);
      const cv = document.createElement('canvas'), k = 2.5; cv.width = p.w * k; cv.height = p.h * k;
      await doc.base(p, cv, k);
      const jpg = await out.embedJpg(await (await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.92))).arrayBuffer());
      page.drawImage(jpg, { x: 0, y: 0, width: p.w, height: p.h }); cv.width = 0;
    }
    const items = doc.items(p.id), dark = isDark(p);
    for (const [part, mode] of [[items.filter(i => i.kind === 'marker'), dark ? BlendMode.Normal : BlendMode.Multiply], [items.filter(i => i.kind !== 'marker' && i.kind !== 'cover'), BlendMode.Normal]]) {
      if (!part.length) continue;
      const cv = document.createElement('canvas'), k = Math.min(3.2, 4000 / Math.max(p.w, p.h)); cv.width = Math.round(p.w * k); cv.height = Math.round(p.h * k);
      const c = cv.getContext('2d'); c.scale(k, k); drawAll(c, part, { dark, who: 'export' });
      const png = await out.embedPng(await (await new Promise(r => cv.toBlob(r, 'image/png'))).arrayBuffer()); cv.width = 0;
      // Laid over the part of the page that is seen, and turned with it.
      const b = page.getCropBox(), { degrees } = window.PDFLib;
      const at = { 0: [b.x, b.y], 90: [b.x + b.width, b.y], 180: [b.x + b.width, b.y + b.height], 270: [b.x, b.y + b.height] }[turn] || [b.x, b.y];
      const side = turn % 180 !== 0;
      page.drawImage(png, { x: at[0], y: at[1], width: side ? b.height : b.width, height: side ? b.width : b.height, rotate: degrees(turn), blendMode: mode });
    }
    if (++n % 5 === 0) { say(`PDF: ${n} / ${doc.pages.length}`); await new Promise(r => setTimeout(r)); }
  }
  return new Blob([await out.save()], { type: 'application/pdf' });
}
