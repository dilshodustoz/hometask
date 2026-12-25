// What is drawn on a page, in the same form as DNotes on the Mac keeps it: page points from the top left corner.
// kinds: pen [x,y,pressure], marker, line, arrow, rect, ellipse, text, cover.
export const COVER = '#EA580C';
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)).replace(/-/g, '').slice(0, 16);

export const penWidth = (w, p) => w * (0.35 + 1.3 * Math.min(1, Math.max(0, p)));
const head = w => Math.max(10, w * 4.5);
export const box = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])];
const FONT = '-apple-system, "SF Pro Text", Inter, system-ui, sans-serif';
export const fontOf = i => `500 ${Math.max(6, i.width)}px ${FONT}`;
const LINE = 1.22;

const meter = document.createElement('canvas').getContext('2d');
export function textSize(i) {
  meter.font = fontOf(i);
  const l = (i.text || ' ').split('\n');
  return [Math.max(...l.map(t => meter.measureText(t).width)) + 2, l.length * i.width * LINE + 2];
}

/** Where the item leaves marks, with its width: [x, y, w, h]. */
export function bounds(i) {
  if (!i.pts.length) return null;
  if (i.kind === 'text') return [i.pts[0][0], i.pts[0][1], ...textSize(i)];
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of i.pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  const m = i.kind === 'cover' ? 0 : (i.kind === 'arrow' ? head(i.width) : i.width) + 1;
  return [x0 - m, y0 - m, x1 - x0 + 2 * m, y1 - y0 + 2 * m];
}
export const meet = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
export const join = (a, b) => {
  if (!a || !b) return a || b;
  const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]);
  return [x, y, Math.max(a[0] + a[2], b[0] + b[2]) - x, Math.max(a[1] + a[3], b[1] + b[3]) - y];
};

function smooth(p) {
  const s = new Path2D();
  s.moveTo(p[0][0], p[0][1]);
  if (p.length === 1) { s.lineTo(p[0][0] + 0.01, p[0][1]); return s; }
  for (let k = 1; k < p.length - 1; k++) s.quadraticCurveTo(p[k][0], p[k][1], (p[k][0] + p[k + 1][0]) / 2, (p[k][1] + p[k + 1][1]) / 2);
  s.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
  return s;
}

/** The shape of a pen line whose width follows the pressure: one filled outline without joints. */
export function outline(pts, width) {
  const out = new Path2D(), last = pts.length - 1;
  const rad = k => penWidth(width, pts[k].length > 2 ? pts[k][2] : 0.5) / 2;
  const dot = (x, y, r) => { out.moveTo(x + r, y); out.arc(x, y, r, 0, Math.PI * 2); out.closePath(); };
  if (last < 0) return out;
  if (last === 0) { dot(pts[0][0], pts[0][1], rad(0)); return out; }
  const L = [[pts[0][0], pts[0][1], rad(0)]];
  let fx = pts[0][0], fy = pts[0][1], fr = rad(0);
  for (let k = 1; k <= last; k++) {
    const cx = pts[k][0], cy = pts[k][1], end = k === last;
    const tx = end ? cx : (cx + pts[k + 1][0]) / 2, ty = end ? cy : (cy + pts[k + 1][1]) / 2;
    const tr = end ? rad(k) : (rad(k) + rad(k + 1)) / 2;
    const n = Math.min(24, Math.max(1, Math.floor((Math.hypot(cx - fx, cy - fy) + Math.hypot(tx - cx, ty - cy)) / 1.5)));
    for (let s = 1; s <= n; s++) {
      const t = s / n, u = 1 - t, x = u * u * fx + 2 * u * t * cx + t * t * tx, y = u * u * fy + 2 * u * t * cy + t * t * ty, q = L[L.length - 1];
      if (Math.hypot(q[0] - x, q[1] - y) > 0.05) L.push([x, y, fr + (tr - fr) * t]);
    }
    fx = tx; fy = ty; fr = tr;
  }
  dot(...L[0]);
  if (L.length < 2) return out;
  dot(...L[L.length - 1]);
  let pl, pr;
  for (let k = 0; k < L.length; k++) {
    const a = L[Math.max(0, k - 1)], b = L[Math.min(L.length - 1, k + 1)], [x, y, r] = L[k];
    const l = Math.max(1e-4, Math.hypot(b[0] - a[0], b[1] - a[1])), nx = -(b[1] - a[1]) / l * r, ny = (b[0] - a[0]) / l * r;
    const le = [x + nx, y + ny], ri = [x - nx, y - ny];
    if (k > 0) {
      let q = [pl, le, ri, pr], area = 0;
      for (let n = 0; n < 4; n++) { const c = q[n], d = q[(n + 1) % 4]; area += c[0] * d[1] - d[0] * c[1]; }
      if (area < 0) q.reverse();
      out.moveTo(q[0][0], q[0][1]); out.lineTo(q[1][0], q[1][1]); out.lineTo(q[2][0], q[2][1]); out.lineTo(q[3][0], q[3][1]); out.closePath();
      // A sharp turn gets a round corner.
      if (k < L.length - 1 && Math.cos(Math.atan2(b[1] - y, b[0] - x) - Math.atan2(y - a[1], x - a[0])) < 0.94) dot(x, y, r);
    }
    pl = le; pr = ri;
  }
  return out;
}

// Shapes of finished lines are kept: a page is painted again after every stroke.
const shapes = new WeakMap();
const shapeOf = i => {
  let s = shapes.get(i);
  if (!s) shapes.set(i, s = i.kind === 'pen' && !i.pts.every(p => p.length < 3 || p[2] === 0.5) ? { fill: outline(i.pts, i.width) } : { line: smooth(i.pts) });
  return s;
};

/** who: 'teacher' sees through covers, 'students' don't, 'export' has none. */
export function drawItem(c, i, { dark = false, who = 'teacher', live = false } = {}) {
  if (!i.pts.length) return;
  c.save();
  c.strokeStyle = c.fillStyle = i.color; c.lineWidth = i.width; c.lineCap = c.lineJoin = 'round';
  const [a, b] = i.pts;
  switch (i.kind) {
    case 'pen': { const s = live ? { fill: outline(i.pts, i.width) } : shapeOf(i); s.fill ? c.fill(s.fill) : c.stroke(s.line); break; }
    case 'marker':
      if (live) c.globalAlpha = dark ? 0.45 : 0.75;
      else if (dark) c.globalAlpha = 0.45; else { c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.75; }
      c.lineCap = i.pts.length < 2 ? 'round' : 'butt';
      c.stroke(live ? smooth(i.pts) : shapeOf(i).line); break;
    case 'line': if (b) { c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); } break;
    case 'arrow': if (b) {
      const l = head(i.width), d = Math.atan2(b[1] - a[1], b[0] - a[0]);
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]);
      for (const s of [-1, 1]) { c.moveTo(b[0], b[1]); c.lineTo(b[0] - l * Math.cos(d + s * 0.5), b[1] - l * Math.sin(d + s * 0.5)); }
      c.stroke();
    } break;
    case 'rect': if (b) { c.lineJoin = 'miter'; c.strokeRect(...box(a, b)); } break;
    case 'ellipse': if (b) { const [x, y, w, h] = box(a, b); c.beginPath(); c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); c.stroke(); } break;
    case 'text': c.font = fontOf(i); c.textBaseline = 'alphabetic'; (i.text || '').split('\n').forEach((t, n) => c.fillText(t, a[0], a[1] + i.width * (0.97 + n * LINE))); break;
    case 'cover': if (b && who !== 'export') {
      const r = box(a, b);
      c.fillStyle = COVER; c.globalAlpha = who === 'students' ? (i.open ? 0 : 1) : i.open ? 0.08 : 0.82; c.fillRect(...r);
      if (who !== 'students') { c.globalAlpha = 1; c.lineWidth = 1; c.setLineDash([4, 3]); c.strokeStyle = COVER; c.strokeRect(...r); }
    } break;
  }
  c.restore();
}

/** Markers lie under the ink, covers over everything. */
const layer = i => i.kind === 'marker' ? 0 : i.kind === 'cover' ? 2 : 1;
export function drawAll(c, items, o = {}, clip = null) {
  for (let l = 0; l < 3; l++) for (const i of items) {
    if (layer(i) !== l || o.skip?.has(i.id)) continue;
    if (clip) { const b = bounds(i); if (!b || !meet([b[0] - 2, b[1] - 2, b[2] + 4, b[3] + 4], clip)) continue; }
    drawItem(c, i, o);
  }
}

const dist = (x, y, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)) : 0;
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
};
export function hit(i, x, y, reach) {
  const f = bounds(i);
  if (!f || x < f[0] - reach || y < f[1] - reach || x > f[0] + f[2] + reach || y > f[1] + f[3] + reach) return false;
  const d = reach + i.width / 2, p = i.pts;
  if (i.kind === 'text' || i.kind === 'cover') return true;
  if (p.length === 1) return Math.hypot(x - p[0][0], y - p[0][1]) <= d;
  if (i.kind === 'rect') { const [X, Y, w, h] = box(p[0], p[1]), c = [[X, Y], [X + w, Y], [X + w, Y + h], [X, Y + h]]; return c.some((q, n) => dist(x, y, q, c[(n + 1) % 4]) <= d); }
  if (i.kind === 'ellipse') {
    const [X, Y, w, h] = box(p[0], p[1]), rx = Math.max(1, w / 2), ry = Math.max(1, h / 2), a = Math.atan2((y - Y - ry) / ry, (x - X - rx) / rx);
    return Math.hypot(x - X - rx - rx * Math.cos(a), y - Y - ry - ry * Math.sin(a)) <= d;
  }
  for (let k = 1; k < p.length; k++) if (dist(x, y, p[k - 1], p[k]) <= d) return true;
  return false;
}
export const moved = (i, dx, dy) => ({ ...i, pts: i.pts.map(p => [p[0] + dx, p[1] + dy, ...p.slice(2)]) });
export const scaled = (i, ox, oy, k) => ({ ...i, width: i.kind === 'text' ? Math.max(6, i.width * k) : i.width, pts: i.pts.map(p => [ox + (p[0] - ox) * k, oy + (p[1] - oy) * k, ...p.slice(2)]) });
export const tidy = i => ({ ...i, pts: i.pts.map(p => p.map((v, k) => k < 2 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100)) });
