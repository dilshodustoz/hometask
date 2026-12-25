// One half of the window: the pages of a document under the pen and the fingers.
import { drawAll, drawItem, bounds, hit, join, moved, scaled, uid, textSize, penWidth } from './ink.js';
import { isDark } from './doc.js';

const GAP = 14, MAXPIX = 9e6, SHAPES = new Set(['line', 'arrow', 'rect', 'ellipse', 'cover']);
const dpr = () => Math.min(3, devicePixelRatio || 1);
const el = (t, c) => { const e = document.createElement(t); if (c) e.className = c; return e; };

export class Pane {
  /** app: tool(), color(t), width(t), fingers(), who(), ring(x, y), active(pane), tick(pane), picked(pane), say(text) */
  constructor(root, app) {
    this.root = root; this.app = app; this.doc = null;
    this.stage = el('div', 'stage'); this.world = el('div', 'world'); this.over = el('canvas', 'over');
    this.stage.append(this.world, this.over); root.append(this.stage);
    this.z = 1; this.x = 0; this.y = 0; this.fit = true; this.cells = new Map(); this.touches = new Map(); this.sel = null; this.trail = [];
    this.jobs = Promise.resolve();
    new ResizeObserver(() => this.resize()).observe(this.stage);
    this.listen();
  }

  // The document

  async show(doc) {
    this.drop(); this.doc = doc;
    if (!doc) return;
    doc.views.add(this); this.measure();
    const s = doc.data.seat;
    this.fit = !s || s.fit !== false; this.resize(true);
    if (s?.page) { const n = doc.pages.findIndex(p => p.id === s.page); if (n >= 0) { if (s.z && !this.fit) this.z = s.z; this.y = (this.tops[n] + (s.dy || 0)) * this.z; this.x = (s.dx || 0) * this.z; } }
    this.clamp(); this.place();
  }
  drop() {
    if (!this.doc) return;
    this.endText(); this.cancel(); this.sel = null; clearTimeout(this.seatTimer); this.sit();
    for (const id of [...this.cells.keys()]) this.free(id);
    const d = this.doc; d.views.delete(this); this.doc = null; d.close(); this.wipe();
  }
  changed(what, page) {
    if (what === 'ink') { const c = this.cells.get(page); if (c) this.paint(c); if (this.sel?.page === page && !this.act) { const ids = new Set(this.doc.items(page).map(i => i.id)); this.sel.ids = new Set([...this.sel.ids].filter(i => ids.has(i))); if (!this.sel.ids.size) this.sel = null; this.app.picked(this); this.redraw(); } }
    if (what === 'pages') { this.sel = null; this.app.picked(this); for (const id of [...this.cells.keys()]) if (!this.doc.page(id)) this.free(id); this.measure(); this.clamp(); this.place(); }
    this.app.tick(this, what, page);
  }
  measure() {
    let y = GAP; this.tops = []; this.W = Math.max(...this.doc.pages.map(p => p.w)) + 2 * GAP;
    for (const p of this.doc.pages) { this.tops.push(y); y += p.h + GAP; }
    this.H = y;
  }
  left(p) { return (this.W - p.w) / 2; }

  // The camera: a point of the paper times z, minus x and y, is a point of the screen

  resize(first) {
    const r = this.stage.getBoundingClientRect(), k = dpr();
    if (!r.width || !r.height) return;
    const mid = this.doc && !first ? (this.y + (this.vh || r.height) / 3) / this.z : 0;
    this.vw = r.width; this.vh = r.height;
    this.over.width = Math.round(r.width * k); this.over.height = Math.round(r.height * k);
    if (!this.doc) return;
    if (this.fit) { this.z = this.fitScale(); this.y = mid * this.z - (first ? 0 : this.vh / 3); }
    this.clamp(); this.place(); this.redraw();
  }
  fitScale() { return this.app.wholePage() ? Math.min(this.vw / this.W, this.vh / (Math.max(...this.doc.pages.map(p => p.h)) + 2 * GAP)) : this.vw / this.W; }
  setFit() { this.fit = true; const top = this.y / this.z; this.z = this.fitScale(); this.y = top * this.z; this.clamp(); this.place(); this.sitSoon(); }
  clamp() {
    const w = this.W * this.z, h = this.H * this.z, foot = this.app.foot();
    this.x = w <= this.vw ? (w - this.vw) / 2 : Math.min(w - this.vw, Math.max(0, this.x));
    this.y = h + foot <= this.vh ? Math.min(0, (h - this.vh) / 2) : Math.min(h + foot - this.vh, Math.max(0, this.y));
  }
  zoomAt(z, sx, sy, final) {
    z = Math.min(8, Math.max(this.fitScale() * 0.5, z));
    const px = (sx + this.x) / this.z, py = (sy + this.y) / this.z;
    this.x = px * z - sx; this.y = py * z - sy; this.z = z; this.fit = Math.abs(z / this.fitScale() - 1) < 0.03;
    this.clamp(); final ? this.place() : this.move();
  }
  go(n, smooth) {
    n = Math.max(0, Math.min(this.doc.pages.length - 1, n));
    const y = (this.tops[n] - GAP / 2) * this.z; this.stop();
    if (!smooth || Math.abs(y - this.y) > this.vh * 3 || matchMedia('(prefers-reduced-motion:reduce)').matches) { this.y = y; this.clamp(); this.place(); this.sitSoon(); return; }
    const from = this.y, t0 = performance.now();
    const f = t => { const u = Math.min(1, (t - t0) / 260), e = 1 - (1 - u) ** 3; this.y = from + (y - from) * e; this.clamp(); if (u < 1) { this.move(); this.fling = requestAnimationFrame(f); } else { this.fling = 0; this.place(); this.sitSoon(); } };
    this.fling = requestAnimationFrame(f);
  }
  get current() {
    if (!this.doc) return 0;
    const m = (this.y + this.vh * 0.4) / this.z; let n = 0;
    while (n < this.tops.length - 1 && this.tops[n + 1] - GAP / 2 <= m) n++;
    return n;
  }
  get page() { return this.doc?.pages[this.current]; }
  sitSoon() { clearTimeout(this.seatTimer); this.seatTimer = setTimeout(() => this.sit(), 2500); }
  sit() {
    if (!this.doc || !this.seen) return;
    this.seen = false;
    const n = this.current, p = this.doc.pages[n]; if (!p) return;
    this.doc.data.seat = { page: p.id, dy: Math.round(this.y / this.z - this.tops[n]), dx: Math.round(this.x / this.z), z: this.z, fit: this.fit }; this.doc.saveSoon();
  }

  /** Moves what is on the screen; pictures come later, in `place`. */
  move() {
    const k = this.z / (this.lz || this.z);
    this.world.style.transform = `translate3d(${-Math.round(this.x * dpr()) / dpr()}px,${-Math.round(this.y * dpr()) / dpr()}px,0) scale(${k})`;
    this.seen = true; this.redraw(); this.pages(false); this.app.tick(this, 'move');
  }
  /** Lays the pages out for this size and sharpens them. */
  place() {
    if (!this.doc || !this.vw) return;
    this.lz = this.z; this.move(); this.pages(true);
  }
  pages(sharp) {
    const top = (this.y - this.vh * 0.6) / this.z, end = (this.y + this.vh * 1.6) / this.z, want = new Set();
    this.doc.pages.forEach((p, n) => {
      if (this.tops[n] + p.h < top || this.tops[n] > end) return;
      want.add(p.id);
      let c = this.cells.get(p.id);
      if (!c) {
        c = { p, el: el('div', 'page'), cv: el('canvas'), base: el('canvas'), k: 0 }; c.el.append(c.cv); this.world.append(c.el); this.cells.set(p.id, c);
        if (isDark(p)) c.el.classList.add('dark'); this.doc.loadInk(p.id);
      }
      c.p = p; const s = c.el.style, z = this.lz;
      s.left = this.left(p) * z + 'px'; s.top = this.tops[n] * z + 'px'; s.width = p.w * z + 'px'; s.height = p.h * z + 'px';
    });
    for (const id of [...this.cells.keys()]) if (!want.has(id)) this.free(id);
    clearTimeout(this.sharpTimer);
    if (sharp) this.sharpen(); else this.sharpTimer = setTimeout(() => this.lz === this.z ? this.sharpen() : this.touches.size || this.place(), 90);
  }
  free(id) { const c = this.cells.get(id); if (!c) return; if (c.job) { c.job.off = true; c.job.cancel?.(); } if (c.fine) { c.fine.cv.width = c.fine.base.width = 0; } c.cv.width = c.base.width = 0; c.el.remove(); this.cells.delete(id); }

  /** Pages are drawn one after another, those on the screen first. */
  sharpen() {
    const mid = (this.y + this.vh / 2) / this.z, list = [...this.cells.values()].sort((a, b) => Math.abs(this.mid(a) - mid) - Math.abs(this.mid(b) - mid));
    const want = k => p => Math.min(k, Math.sqrt(MAXPIX / (p.w * p.h)));
    for (const c of list) { const k = want(this.z * dpr())(c.p); if (Math.abs(c.k / k - 1) > 0.02 && !(c.job && Math.abs(c.job.k / k - 1) < 0.02)) this.queue(c, k); }
    this.finer();
  }
  mid(c) { const n = this.doc.pages.indexOf(c.p); return this.tops[n] + c.p.h / 2; }
  queue(c, k) {
    if (c.job) { c.job.off = true; c.job.cancel?.(); }
    const job = c.job = { k }, doc = this.doc;
    this.jobs = this.jobs.then(async () => {
      if (job.off) return;
      const b = el('canvas'); b.width = Math.round(c.p.w * k); b.height = Math.round(c.p.h * k);
      try {
        await doc.base(c.p, b, k, 0, 0, job);
        if (job.off) { b.width = 0; return; }
        c.base.width = 0; c.base = b; c.k = k; c.cv.width = b.width; c.cv.height = b.height; c.el.classList.remove('bad'); c.el.classList.add('done'); this.paint(c);
      } catch (e) { b.width = 0; if (!job.off && e?.name !== 'RenderingCancelledException') { c.el.classList.add('bad'); this.app.failed?.(e); } }
      if (c.job === job) c.job = null;
    });
  }
  /** Zoomed in further than a whole page can be drawn sharply, only the part on the screen is. */
  finer() {
    for (const c of this.cells.values()) {
      const p = c.p, k = this.z * dpr(), n = this.doc.pages.indexOf(p), need = k > Math.sqrt(MAXPIX / (p.w * p.h)) * 1.05;
      const x0 = Math.max(0, this.x / this.z - this.left(p)), y0 = Math.max(0, this.y / this.z - this.tops[n]);
      const x1 = Math.min(p.w, (this.x + this.vw) / this.z - this.left(p)), y1 = Math.min(p.h, (this.y + this.vh) / this.z - this.tops[n]);
      if (!need || x1 <= x0 || y1 <= y0) { if (c.fine) { c.fine.cv.remove(); c.fine.cv.width = c.fine.base.width = 0; c.fine = null; } if (c.fjob) { c.fjob.off = true; c.fjob = null; } continue; }
      const f = c.fine || c.fjob;
      if (f && f.k === k && f.x <= x0 && f.y <= y0 && f.x + f.w >= x1 && f.y + f.h >= y1) continue;
      if (c.fjob) { c.fjob.off = true; c.fjob.cancel?.(); }
      const m = 40 / this.z, x = Math.max(0, x0 - m), y = Math.max(0, y0 - m), w = Math.min(p.w, x1 + m) - x, h = Math.min(p.h, y1 + m) - y, job = c.fjob = { k, x, y, w, h }, doc = this.doc;
      this.jobs = this.jobs.then(async () => {
        if (job.off || !this.cells.has(p.id)) return;
        const cv = el('canvas', 'fine'), base = el('canvas'); cv.width = base.width = Math.round(w * k); cv.height = base.height = Math.round(h * k);
        try { await doc.base(p, base, k, x, y, job); } catch { base.width = 0; if (c.fjob === job) c.fjob = null; return; }
        if (job.off) { base.width = 0; return; }
        const s = cv.style; s.left = x / p.w * 100 + '%'; s.top = y / p.h * 100 + '%'; s.width = w / p.w * 100 + '%'; s.height = h / p.h * 100 + '%';
        const old = c.fine; c.fine = { cv, base, k, x, y, w, h }; c.fjob = null; this.paint(c); c.el.append(cv);
        if (old) { old.cv.remove(); old.cv.width = old.base.width = 0; }
      });
    }
  }
  /** The page and its ink into the canvas that is seen; `clip` in points of the page. */
  paint(c, clip = null, skip = c.skip) {
    c.skip = skip;
    for (const s of [c.k ? { cv: c.cv, base: c.base, k: c.k, x: 0, y: 0 } : null, c.fine]) {
      if (!s || !s.base.width) continue;
      const g = s.cv.getContext('2d', { alpha: false }); g.setTransform(1, 0, 0, 1, 0, 0); g.save();
      if (clip) { const a = [Math.floor((clip[0] - s.x) * s.k) - 2, Math.floor((clip[1] - s.y) * s.k) - 2]; g.beginPath(); g.rect(a[0], a[1], Math.ceil(clip[2] * s.k) + 5, Math.ceil(clip[3] * s.k) + 5); g.clip(); }
      g.drawImage(s.base, 0, 0); g.setTransform(s.k, 0, 0, s.k, -s.x * s.k, -s.y * s.k);
      drawAll(g, this.doc.items(c.p.id), { dark: isDark(c.p), who: this.app.who(), skip }, clip && [clip[0] - 3, clip[1] - 3, clip[2] + 6, clip[3] + 6]);
      g.restore();
    }
  }
  repaint() { for (const c of this.cells.values()) this.paint(c); this.redraw(); }

  // Above the pages: the line being drawn, what is chosen, the laser

  redraw() { if (!this.frame) this.frame = requestAnimationFrame(() => { this.frame = 0; this.draw(); }); }
  wipe() { const g = this.over.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); if (this.inked !== false) g.clearRect(0, 0, this.over.width, this.over.height); this.inked = false; return g; }
  on(g, page) { const k = dpr(), n = this.doc.pages.findIndex(p => p.id === page), p = this.doc.pages[n]; g.setTransform(this.z * k, 0, 0, this.z * k, (this.left(p) * this.z - this.x) * k, (this.tops[n] * this.z - this.y) * k); return p; }
  draw() {
    const g = this.wipe(); if (!this.doc) return;
    const a = this.act, k = dpr();
    this.over.classList.toggle('mult', a?.item?.kind === 'marker' && !isDark(this.doc.page(a.page)));
    if (a?.item) { this.inked = true; const p = this.on(g, a.page); g.beginPath(); g.rect(0, 0, p.w, p.h); g.clip(); drawItem(g, a.item, { live: true, dark: isDark(p), who: this.app.who() }); g.setTransform(1, 0, 0, 1, 0, 0); }
    if (a?.path) { this.inked = true; this.on(g, a.page); g.beginPath(); a.path.forEach((q, n) => n ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.setLineDash([5 / this.z, 4 / this.z]); g.lineWidth = 1.5 / this.z; g.strokeStyle = this.app.accent(); g.fillStyle = this.app.accent() + '18'; g.fill(); g.stroke(); g.setLineDash([]); }
    if (this.sel && this.doc.page(this.sel.page)) {
      this.inked = true; const p = this.on(g, this.sel.page), items = this.selItems();
      if (a?.kind === 'move' || a?.kind === 'scale') drawAll(g, items, { dark: isDark(p), who: this.app.who() });
      const b = items.map(bounds).reduce(join, null);
      if (b) { const m = 5 / this.z; g.setLineDash([5 / this.z, 4 / this.z]); g.lineWidth = 1.5 / this.z; g.strokeStyle = this.app.accent(); g.strokeRect(b[0] - m, b[1] - m, b[2] + 2 * m, b[3] + 2 * m); g.setLineDash([]); g.fillStyle = '#fff'; g.beginPath(); g.arc(b[0] + b[2] + m, b[1] + b[3] + m, 7 / this.z, 0, 7); g.fill(); g.stroke(); }
    }
    g.setTransform(k, 0, 0, k, 0, 0);
    if (this.trail.length) {
      this.inked = true; const now = performance.now(); this.trail = this.trail.filter(q => now - q[2] < 650 || q[3]);
      g.lineCap = 'round';
      for (let n = 1; n < this.trail.length; n++) { const p = this.trail[n - 1], q = this.trail[n], f = Math.max(0, 1 - (now - q[2]) / 650); if (q[4] !== p[4]) continue; g.strokeStyle = `rgba(255,42,31,${0.75 * f})`; g.lineWidth = 2 + 5 * f; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); }
      const q = this.trail[this.trail.length - 1];
      if (q && q[3]) { const r = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], 16); r.addColorStop(0, '#fff'); r.addColorStop(0.3, '#FF2A1F'); r.addColorStop(1, 'rgba(255,42,31,0)'); g.fillStyle = r; g.beginPath(); g.arc(q[0], q[1], 16, 0, 7); g.fill(); }
      if (this.trail.length) this.redraw();
    } else if (this.hover) {
      this.inked = true; const [x, y] = this.hover, t = this.app.tool(), r = t === 'eraser' ? this.reach() * this.z : Math.max(2, (t === 'pen' ? penWidth(this.app.width(t), 0.5) : this.app.width(t)) * this.z / 2);
      if (!['hand', 'select', 'text', 'cover'].includes(t)) { g.beginPath(); g.arc(x, y, Math.min(60, r), 0, 7); g.fillStyle = t === 'eraser' ? 'rgba(255,255,255,.45)' : this.app.color(t) + '66'; g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,.45)'; g.stroke(); }
    }
  }
  reach() { return 11 / this.z; }

  // Hands

  at(e) { const r = this.stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  /** The page under a point of the screen, and the point on it. */
  spot(x, y, page) {
    const px = (x + this.x) / this.z, py = (y + this.y) / this.z;
    let n = page ? this.doc.pages.findIndex(p => p.id === page) : this.doc.pages.findIndex((p, k) => py >= this.tops[k] - GAP / 2 && py < this.tops[k] + p.h + GAP / 2);
    if (n < 0) return null;
    const p = this.doc.pages[n]; return { page: p.id, p, x: px - this.left(p), y: py - this.tops[n] };
  }
  listen() {
    const s = this.stage, stop = e => e.preventDefault();
    // Without this iPad scrolls under the Pencil, writes with Scribble and shows its loupe.
    for (const t of ['touchstart', 'touchmove']) s.addEventListener(t, e => { if (!e.target.closest?.('textarea')) stop(e); }, { passive: false });
    for (const t of ['gesturestart', 'gesturechange', 'contextmenu', 'selectstart', 'dragstart']) s.addEventListener(t, e => { if (!e.target.closest?.('textarea')) stop(e); });
    s.addEventListener('pointerdown', e => { if (this.doc && !e.target.closest('textarea')) this.down(e); });
    s.addEventListener('pointermove', e => this.doc && this.moving(e));
    for (const t of ['pointerup', 'pointercancel']) s.addEventListener(t, e => this.doc && this.up(e, t === 'pointercancel'));
    s.addEventListener('pointerleave', e => { if (this.hover) { this.hover = null; this.redraw(); } });
    s.addEventListener('wheel', e => { if (!this.doc) return; stop(e); this.app.active(this); if (e.ctrlKey) this.zoomAt(this.z * Math.exp(-e.deltaY / 200), ...this.at(e)); else { this.x += e.deltaX; this.y += e.deltaY; this.clamp(); this.move(); } this.sitSoon(); }, { passive: false });
  }
  down(e) {
    const [x, y] = this.at(e), now = performance.now();
    this.app.active(this); this.stop(); this.hover = null;
    try { this.stage.setPointerCapture(e.pointerId); } catch { }
    if (e.pointerType === 'touch') {
      // A palm that lies on the page while the pen writes, or has just written.
      if (this.penDown || now - (this.penAt || 0) < 250) return;
      this.touches.set(e.pointerId, { x, y, x0: x, y0: y, t: now });
      if (this.touches.size === 1) {
        this.tap = { t: now, n: 1, far: false }; this.speed = [];
        if (this.app.fingers() && this.app.tool() !== 'hand') { this.endText(); this.finger = e.pointerId; this.begin(e, x, y); return; }
        this.hold(x, y);
      } else {
        clearTimeout(this.holdTimer); if (this.tap) this.tap.n = Math.max(this.tap.n, this.touches.size);
        if (this.finger != null) { this.finger = null; this.cancel(); }
        this.grip();
      }
      return;
    }
    if (e.button && e.pointerType === 'mouse' && e.button !== 1) { this.app.ring(e.clientX, e.clientY); return; }
    if (e.pointerType === 'pen') { this.penDown = true; this.app.penSeen(); this.touches.clear(); this.finger = null; this.cancel(); }
    this.drawId = e.pointerId; this.endText();
    if (this.app.tool() === 'hand' || e.button === 1) { this.touches.set(e.pointerId, { x, y, x0: x, y0: y, t: now }); this.tap = { t: now, n: 1, far: false }; this.speed = []; this.hold(x, y); return; }
    this.begin(e, x, y);
  }
  grip() { const [a, b] = [...this.touches.values()]; if (!b) { this.pinch = null; return; } this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: this.z }; }
  /** Held still, the pen or a finger opens the ring. */
  hold(x, y) {
    clearTimeout(this.holdTimer); this.holdAt = [x, y];
    this.holdTimer = setTimeout(() => { if (this.act?.erased || this.act?.kind === 'move') return; this.cancel(); this.touches.clear(); this.tap = null; this.finger = null; this.drawId = null; const r = this.stage.getBoundingClientRect(); this.app.ring(r.left + x, r.top + y); }, 480);
  }
  still(x, y) { if (this.holdAt && Math.hypot(x - this.holdAt[0], y - this.holdAt[1]) > 5) { clearTimeout(this.holdTimer); this.holdAt = null; } }
  moving(e) {
    const [x, y] = this.at(e);
    if (e.pointerType !== 'touch' && !e.buttons) { if (e.pointerType === 'pen' || e.pointerType === 'mouse') { this.hover = [x, y]; this.redraw(); } return; }
    if (this.holdAt) this.still(x, y);
    const t = this.touches.get(e.pointerId);
    if (this.act && (e.pointerId === this.drawId || e.pointerId === this.finger)) { if (t) { t.x = x; t.y = y; } this.along(e); return; }
    if (!t) return;
    const dx = x - t.x, dy = y - t.y; t.x = x; t.y = y;
    if (this.tap && Math.hypot(x - t.x0, y - t.y0) > 9) this.tap.far = true;
    if (this.touches.size === 1) {
      if (!this.tap?.far && !this.panning) return;
      this.panning = true; this.x -= dx; this.y -= dy; const now = performance.now(); this.speed.push([dx, dy, now]); this.speed = this.speed.filter(s => now - s[2] < 90); this.clamp(); this.move();
    } else if (this.pinch) {
      const [a, b] = [...this.touches.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      if (!this.tap?.far) return;
      this.panning = true; this.x -= mx - this.pinch.x; this.y -= my - this.pinch.y; this.pinch.x = mx; this.pinch.y = my;
      this.zoomAt(this.pinch.z * d / Math.max(20, this.pinch.d), mx, my);
    }
  }
  up(e, off) {
    clearTimeout(this.holdTimer); this.holdAt = null;
    if (e.pointerType === 'pen') { this.penDown = false; this.penAt = performance.now(); }
    const was = this.touches.get(e.pointerId); this.touches.delete(e.pointerId);
    if (e.pointerId === this.drawId || e.pointerId === this.finger) { this.drawId = this.finger = null; if (this.act) { off ? this.cancel() : this.finish(e); this.tap = null; return; } }
    if (!was) return;
    if (this.touches.size) { this.grip(); this.speed = []; return; }
    const now = performance.now(), t = this.tap; this.tap = null; this.pinch = null;
    if (t && !t.far && !off && now - t.t < 350) {
      this.panning = false;
      if (t.n === 2) this.app.undo(this, true); else if (t.n === 3) this.app.undo(this, false); else this.tapped(was.x, was.y);
      return;
    }
    if (this.panning) { this.panning = false; this.throw(); }
  }
  /** The page goes on by itself after a quick push, as everywhere on iPad. */
  throw() {
    const s = (this.speed || []).filter(q => performance.now() - q[2] < 90);
    let vx = 0, vy = 0;
    if (s.length > 1) { const t = Math.max(8, s[s.length - 1][2] - s[0][2]); vx = s.slice(1).reduce((a, q) => a + q[0], 0) / t; vy = s.slice(1).reduce((a, q) => a + q[1], 0) / t; }
    if (Math.hypot(vx, vy) < 0.15) { this.place(); this.sitSoon(); return; }
    let last = performance.now();
    const f = now => {
      const dt = Math.min(40, Math.max(0, now - last)); last = now; const x = this.x, y = this.y;
      this.x -= vx * dt; this.y -= vy * dt; const d = 0.998 ** dt; vx *= d; vy *= d; this.clamp();
      if (Math.hypot(vx, vy) < 0.03 || dt && Math.abs(this.x - x) + Math.abs(this.y - y) < 0.01) { this.fling = 0; this.place(); this.sitSoon(); return; }
      this.move(); this.fling = requestAnimationFrame(f);
    };
    this.fling = requestAnimationFrame(f);
  }
  stop() { if (this.fling) { cancelAnimationFrame(this.fling); this.fling = 0; } }

  tapped(x, y) {
    const s = this.spot(x, y); if (!s) return;
    if (this.toggleCover(s)) return;
    const t = this.app.tool();
    if (t === 'text') { this.write(s); return; }
    const hitOne = [...this.doc.items(s.page)].reverse().find(i => hit(i, s.x, s.y, 14 / this.z));
    if (t === 'select' || this.sel) { this.sel = hitOne && t === 'select' ? { page: s.page, ids: new Set([hitOne.id]) } : null; this.app.picked(this); this.redraw(); }
  }
  toggleCover(s) {
    const c = [...this.doc.items(s.page)].reverse().find(i => i.kind === 'cover' && hit(i, s.x, s.y, 0)); if (!c) return false;
    this.doc.put(s.page, this.doc.items(s.page).map(i => i === c ? { ...i, open: !i.open } : i)); return true;
  }

  // Drawing

  force(e) { return e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.5; }
  begin(e, x, y) {
    const s = this.spot(x, y); if (!s) return;
    const t = this.app.tool();
    if (t === 'laser') { this.act = { kind: 'laser', n: Math.random() }; this.trail.push([x, y, performance.now(), true, this.act.n]); this.redraw(); this.hold(x, y); return; }
    if (!this.doc.ready(s.page)) { this.app.say('Chizmalar yuklanmoqda…'); this.doc.loadInk(s.page); return; }
    this.hold(x, y);
    if (t === 'select') {
      if (this.sel?.page === s.page) {
        const b = this.selItems().map(bounds).reduce(join, null), m = 5 / this.z;
        if (b && Math.hypot(s.x - b[0] - b[2] - m, s.y - b[1] - b[3] - m) < 20 / this.z) { this.lift('scale', s, b); return; }
        if (b && s.x > b[0] - m && s.y > b[1] - m && s.x < b[0] + b[2] + m && s.y < b[1] + b[3] + m) { this.lift('move', s, b); return; }
      }
      const one = [...this.doc.items(s.page)].reverse().find(i => hit(i, s.x, s.y, 8 / this.z));
      if (one) { this.sel = { page: s.page, ids: new Set([one.id]) }; this.app.picked(this); this.lift('move', s, bounds(one)); return; }
      this.sel = null; this.app.picked(this); this.act = { kind: 'lasso', page: s.page, path: [[s.x, s.y]] }; return;
    }
    if (this.sel) { this.sel = null; this.app.picked(this); }
    if (t === 'text') { this.act = { kind: 'text', page: s.page, s }; return; }
    if (t === 'eraser') { this.act = { kind: 'erase', page: s.page, before: this.doc.items(s.page), last: [s.x, s.y] }; this.rub(s.x, s.y); return; }
    const item = { id: uid(), kind: t, color: this.app.color(t), width: this.app.width(t), pts: [t === 'pen' ? [s.x, s.y, this.force(e)] : [s.x, s.y]] };
    this.act = { kind: SHAPES.has(t) ? 'shape' : 'ink', page: s.page, item, s }; this.redraw();
  }
  lift(kind, s, b) { this.act = { kind, page: s.page, from: [s.x, s.y], box: b, before: this.doc.items(s.page), items: this.selItems() }; }
  selItems() { if (this.act?.now) return this.act.now; return this.doc.items(this.sel.page).filter(i => this.sel.ids.has(i.id)); }
  along(e) {
    const a = this.act, many = a.kind === 'ink' || a.kind === 'erase' || a.kind === 'laser' ? e.getCoalescedEvents?.() : null;
    for (const v of many?.length ? many : [e]) {
      const [x, y] = this.at(v);
      if (a.kind === 'laser') { const l = this.trail[this.trail.length - 1]; if (l) l[3] = false; this.trail.push([x, y, performance.now(), true, a.n]); continue; }
      const s = this.spot(x, y, a.page);
      if (a.kind === 'ink') { const p = a.item.pts, q = p[p.length - 1]; if (Math.hypot(s.x - q[0], s.y - q[1]) * this.z < 0.8) { if (p.length === 1 && q.length > 2) q[2] = Math.max(q[2], this.force(e)); continue; } p.push(a.item.kind === 'pen' ? [s.x, s.y, q[2] * 0.4 + this.force(v.pressure === undefined ? e : v) * 0.6] : [s.x, s.y]); }
      else if (a.kind === 'shape') {
        let px = s.x, py = s.y; const o = a.item.pts[0];
        // Nearly straight becomes straight.
        if (a.item.kind === 'line' || a.item.kind === 'arrow') { const d = Math.atan2(py - o[1], px - o[0]), n = Math.round(d / (Math.PI / 2)) * Math.PI / 2, l = Math.hypot(px - o[0], py - o[1]); if (Math.abs(d - n) < 0.05) { px = o[0] + Math.cos(n) * l; py = o[1] + Math.sin(n) * l; } }
        a.item.pts[1] = [px, py];
      }
      else if (a.kind === 'erase') { const [lx, ly] = a.last, n = Math.max(1, Math.ceil(Math.hypot(s.x - lx, s.y - ly) / this.reach())); for (let k = 1; k <= n; k++) this.rub(lx + (s.x - lx) * k / n, ly + (s.y - ly) * k / n); a.last = [s.x, s.y]; }
      else if (a.kind === 'lasso') a.path.push([s.x, s.y]);
      else if (a.kind === 'move' || a.kind === 'scale') {
        const dx = s.x - a.from[0], dy = s.y - a.from[1];
        if (!a.now) { if (Math.hypot(dx, dy) * this.z < 4) continue; const c = this.cells.get(a.page); a.now = a.items; if (c) this.paint(c, null, this.sel.ids); }
        a.now = a.items.map(a.kind === 'move' ? i => moved(i, dx, dy) : (k => i => scaled(i, a.box[0], a.box[1], k))(Math.max(0.1, ((a.box[2] + dx) / a.box[2] + (a.box[3] + dy) / a.box[3]) / 2)));
      }
    }
    this.redraw();
  }
  rub(x, y) {
    const a = this.act, items = this.doc.items(a.page), r = this.reach(), gone = items.filter(i => hit(i, x, y, r));
    if (!gone.length) return;
    a.erased = true; clearTimeout(this.holdTimer);
    this.doc.ink.set(a.page, items.filter(i => !gone.includes(i)));
    const clip = gone.map(bounds).reduce(join, null);
    for (const v of this.doc.views) { const c = v.cells?.get(a.page); if (c) v.paint(c, clip); }
  }
  finish(e) {
    const a = this.act; this.act = null;
    if (a.kind === 'laser') { const l = this.trail[this.trail.length - 1]; if (l) l[3] = false; this.redraw(); return; }
    if (a.kind === 'text') { this.write(a.s); return; }
    if (a.kind === 'erase') { if (a.erased) { const now = this.doc.items(a.page); this.doc.setItems(a.page, now, a.before); } else if (e.pointerType) this.redraw(); return; }
    if (a.kind === 'lasso') {
      if (a.path.length < 3) { this.toggleCover({ page: a.page, x: a.path[0][0], y: a.path[0][1] }); this.redraw(); return; }
      const inside = (x, y) => { let r = false; for (let i = 0, j = a.path.length - 1; i < a.path.length; j = i++) { const [x1, y1] = a.path[i], [x2, y2] = a.path[j]; if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) r = !r; } return r; };
      const ids = this.doc.items(a.page).filter(i => { const b = bounds(i); return inside(b[0] + b[2] / 2, b[1] + b[3] / 2); }).map(i => i.id);
      this.sel = ids.length ? { page: a.page, ids: new Set(ids) } : null; this.app.picked(this); this.redraw(); return;
    }
    if (a.kind === 'move' || a.kind === 'scale') {
      const c = this.cells.get(a.page); if (c) c.skip = null;
      if (a.now) { const m = new Map(a.now.map(i => [i.id, i])); this.doc.setItems(a.page, a.before.map(i => m.get(i.id) || i), a.before); }
      else if (a.items.length === 1 && a.items[0].kind === 'text') this.write({ page: a.page }, a.items[0]);
      else if (a.items.length === 1 && a.items[0].kind === 'cover') { this.toggleCover({ page: a.page, x: a.from[0], y: a.from[1] }); }
      this.app.picked(this); this.redraw(); return;
    }
    const i = a.item;
    if (a.kind === 'shape') { const q = i.pts[1], o = i.pts[0]; if (!q || Math.hypot(q[0] - o[0], q[1] - o[1]) * this.z < 6) { if (i.kind === 'cover') this.toggleCover({ page: a.page, x: o[0], y: o[1] }); this.redraw(); return; } }
    this.doc.push({ page: a.page, before: this.doc.items(a.page), after: [...this.doc.items(a.page), i] });
    this.doc.ink.set(a.page, [...this.doc.items(a.page), i]); this.doc.saveInkSoon(a.page);
    // Only the place of the new line is painted, so that the next one can begin at once.
    for (const v of this.doc.views) { const c = v.cells?.get(a.page); if (c) v.paint(c, bounds(i)); v.app?.tick(v, 'stroke', a.page); }
    this.draw();
  }
  cancel() {
    clearTimeout(this.holdTimer); const a = this.act; this.act = null; if (!a) return;
    if (a.kind === 'laser') this.trail.forEach(q => q[3] = false);
    const c = this.cells.get(a.page); if (c) c.skip = null;
    if (a.kind === 'erase' && a.erased) this.doc.put(a.page, a.before); else if (a.now && c) this.paint(c);
    this.redraw();
  }

  // Writing with the keyboard

  write(s, old) {
    this.endText(); const color = old?.color || this.app.color('text'), width = old?.width || this.app.width('text');
    const at = old ? old.pts[0] : [s.x, s.y - width * 0.6], t = el('textarea', 'typing'), page = s.page;
    t.value = old?.text || ''; t.rows = 1; t.spellcheck = false; t.setAttribute('aria-label', 'Matn');
    const fit = () => {
      const n = this.doc.pages.findIndex(p => p.id === page), p = this.doc.pages[n], css = Math.max(16, width), k = this.z * width / css, [w, h] = textSize({ text: t.value || 'Matn', width: css });
      Object.assign(t.style, { left: (this.left(p) + at[0]) * this.lz + 'px', top: (this.tops[n] + at[1]) * this.lz + 'px', fontSize: css + 'px', color, width: w + 24 + 'px', height: h + 4 + 'px', transform: `scale(${k})` });
    };
    t.addEventListener('input', fit); t.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') this.endText(); }); t.addEventListener('blur', () => this.endText());
    this.world.append(t); this.typing = { t, page, at, old, color, width }; if (old) { this.sel = null; this.app.picked(this); const c = this.cells.get(page); if (c) this.paint(c, null, new Set([old.id])); }
    fit(); t.focus();
  }
  endText() {
    const y = this.typing; if (!y) return; this.typing = null;
    const text = y.t.value.replace(/\s+$/, ''); y.t.remove(); const c = this.cells.get(y.page); if (c) c.skip = null;
    const items = this.doc.items(y.page);
    if (y.old) { if (text !== y.old.text) this.doc.setItems(y.page, text ? items.map(i => i.id === y.old.id ? { ...i, text } : i) : items.filter(i => i.id !== y.old.id)); else if (c) this.paint(c); }
    else if (text) this.doc.setItems(y.page, [...items, { id: uid(), kind: 'text', color: y.color, width: y.width, pts: [y.at], text }]);
  }

  // What is chosen

  selBox() { if (!this.sel || !this.doc) return null; const b = this.selItems().map(bounds).reduce(join, null); if (!b) return null; const n = this.doc.pages.findIndex(p => p.id === this.sel.page), p = this.doc.pages[n]; return [(this.left(p) + b[0]) * this.z - this.x, (this.tops[n] + b[1]) * this.z - this.y, b[2] * this.z, b[3] * this.z]; }
  change(f) { if (!this.sel) return; const { page, ids } = this.sel; this.doc.setItems(page, this.doc.items(page).flatMap(i => ids.has(i.id) ? f(i) : [i])); this.app.picked(this); this.redraw(); }
  removeSel() { this.change(() => []); this.sel = null; this.app.picked(this); this.redraw(); }
  copySel() { const add = this.selItems().map(i => ({ ...moved(i, 18, 18), id: uid() })), page = this.sel.page; this.doc.setItems(page, [...this.doc.items(page), ...add]); this.sel = { page, ids: new Set(add.map(i => i.id)) }; this.app.picked(this); this.redraw(); }
}
