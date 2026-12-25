// Signs of the buttons, and the tools drawn as real things, as in DNotes on the Mac.
const P = {
  home: 'M4 11 12 4l8 7M6 9.5V20h4.5v-5h3v5H18V9.5', side: 'M4 5h16v14H4zM9.5 5v14', plus: 'M12 5v14M5 12h14', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', undo: 'M8 5 4 9l4 4M4 9h9.5a5.5 5.5 0 0 1 0 11H9', redo: 'M16 5l4 4-4 4M20 9h-9.5a5.5 5.5 0 0 0 0 11H15',
  close: 'M6 6l12 12M18 6 6 18', more: 'M5.5 12h.01M12 12h.01M18.500 12h.01', trash: 'M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5', folder: 'M3.500 6.500h6l2 2.500h9v10.500h-17z', file: 'M6.500 3.500h7l4 4v13h-11zM13.500 3.500v4h4', split: 'M4 5h16v14H4zM12 5v14', share: 'M12 15V4M8 7.500 12 3.500l4 4M6.500 11H5v9.500h14V11h-1.500', play: 'M8 5.500v13l10.500-6.500z', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM9 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  pen: 'M8.500 20 7.500 11 12 3.500 16.500 11l-1 9M12 3.500V11M7.500 14h9', marker: 'M5 20h14M8 16l-1-4L15.500 3.500l4 4L11 16z', eraser: 'M9 19.500 3.500 14 14 3.500l6.500 6.500-9.500 9.500zM8.500 9l6.500 6.500M9 19.500h11', line: 'M5 19 19 5', arrow: 'M5 19 19 5M10 5h9v9', rect: 'M3.500 6h17v12h-17z', ellipse: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z', text: 'M4 19 9.500 5 15 19M6 14.500h7M20 19v-6.500M20 15.800a2.700 2.700 0 1 0-5 0 2.700 2.700 0 0 0 5 0z', cover: 'M4 4l16 16M9.500 6.300A10 10 0 0 1 21 12a13 13 0 0 1-2.600 3.300M6 8a13 13 0 0 0-3 4c2 4 5.500 6 9 6 1.300 0 2.500-.300 3.700-.800M10 10a3 3 0 0 0 4 4', eye: 'M3 12c2-4 5.500-6 9-6s7 2 9 6c-2 4-5.500 6-9 6s-7-2-9-6zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', laser: 'M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M18.400 5.600l-2.100 2.100M7.700 16.300l-2.100 2.100', hand: 'M7.500 13V6.500a1.500 1.500 0 0 1 3 0V11 4.500a1.500 1.500 0 0 1 3 0V11 6a1.500 1.500 0 0 1 3 0v6-3a1.500 1.500 0 0 1 3 0v5.500c0 4-2.500 6.500-6 6.500-3 0-4.500-1.200-6-3.700L4.700 13.500c-.900-1.600 1-2.900 2.200-1.600z', select: 'M6 3.500 18 14h-6.500l3 6-2.500 1-3-6L6 18z',
  ring: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', copy: 'M8.500 8.500H20V20H8.500zM15.500 8.500V4H4v11.500h4.500', swap: 'M4 8.500h15M15 4.500l4 4-4 4M20 15.500H5M9 11.500l-4 4 4 4', edit: 'M4 20l1-4L16.500 4.500l3 3L8 19z', cloud: 'M7 18.500a4 4 0 0 1-.500-8 6 6 0 0 1 11.500 1 3.500 3.500 0 0 1-.500 7z', open: 'M12 14V4M8 8l4-4 4 4M4.500 14v6h15v-6', book: 'M5 4h14v16H5zM9 4v16', back2: 'M9 7 4 12l5 5M4 12h16', width: 'M3 12h18M6 9l-3 3 3 3M18 9l3 3-3 3', page: 'M7 3.500h10v17H7z'
};
export const icon = (n, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="${n === 'play' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${n === 'more' ? 3 : 1.7}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`;

const mix = (h, t, to) => '#' + [1, 3, 5].map(n => Math.round(parseInt(h.slice(n, n + 2), 16) * (1 - t) + to * t).toString(16).padStart(2, '0')).join('');
const kept = new Map();
/** The tool standing with its tip up, 38 x 96. */
export function upright(tool, color) {
  const key = tool + color; if (kept.has(key)) return kept.get(key);
  const cv = document.createElement('canvas'), k = 3; cv.width = 38 * k; cv.height = 96 * k;
  const c = cv.getContext('2d'); c.scale(k, k); c.translate(19, 6); c.shadowColor = 'rgba(0,0,0,.3)'; c.shadowBlur = 3 * k; c.shadowOffsetX = 1.5 * k;
  const fill = (path, col, half) => { const g = c.createLinearGradient(-half, 0, half, 0); [[0, mix(col, .22, 0)], [.16, mix(col, .12, 255)], [.3, mix(col, .5, 255)], [.5, col], [.78, mix(col, .18, 0)], [1, mix(col, .42, 0)]].forEach(s => g.addColorStop(...s)); c.fillStyle = g; c.fill(path); c.shadowColor = 'transparent'; c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = .7; c.stroke(path); };
  const poly = (p, col, half) => { const s = new Path2D(); p.forEach((q, n) => n ? s.lineTo(...q) : s.moveTo(...q)); s.closePath(); fill(s, col, half); };
  const cone = (y0, a, y1, b, col, half) => poly([[-a, y0], [a, y0], [b, y1], [-b, y1]], col, half);
  const body = (y0, y1, h, col, r = 2) => { const s = new Path2D(); s.roundRect(-h, y0, 2 * h, y1 - y0, r); fill(s, col, h); };
  const ink = '#2a2a2e', steel = '#c9cdd3', white = '#f4f4f5', orange = '#ea580c';
  if (tool === 'marker') { poly([[-5, 3], [5, 0], [5.5, 13], [-5.5, 13]], color, 5.5); cone(12, 6.5, 26, 11, ink, 11); body(26, 104, 11.5, white, 3); body(34, 52, 11.5, color, .5); }
  else if (tool === 'eraser') { const s = new Path2D('M-11 24V8Q-11 0-3 0H5Q11 0 11 8V24Z'); fill(s, '#f59aa5', 11); body(22, 32, 12, steel, 1); body(32, 104, 11.5, white, 3); body(44, 50, 11.5, orange, .5); }
  else if (tool === 'laser') { body(4, 18, 6, steel); body(16, 104, 9.5, ink, 3); body(24, 27, 9.5, orange, .5); body(46, 62, 4.5, '#ff2a1f', 4); const g = c.createRadialGradient(0, 3, 0, 0, 3, 9); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#ff2a1f'); g.addColorStop(1, 'rgba(255,42,31,0)'); c.fillStyle = g; c.fillRect(-10, -7, 20, 20); }
  else if (tool === 'shape') { cone(0, .6, 8, 3, color, 3); cone(8, 3, 25, 8.5, '#ebc79a', 8.5); body(25, 92, 8.8, orange, .5); }
  else { cone(0, .9, 9, 3.2, color, 3.2); cone(9, 3.2, 27, 8.6, steel, 8.6); body(27, 104, 9, ink, 3); body(29, 39, 9, color, .5); }
  const u = cv.toDataURL(); kept.set(key, u); return u;
}
