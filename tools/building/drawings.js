// Draws the building sheets as SVG (A3, 1 unit = 1 mm) into diagrams/building/<discipline>/ and one HTML file for the PDF.
const fs = require('fs'), path = require('path');
const B = require('./building'), { furnish, bath } = require('./furniture'), P3 = require('./design');
const OUT = path.join(__dirname, '../../diagrams/building'), HTML = process.argv[2];
const logo = 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, '../../media/logo/logo_small.png')).toString('base64');
const NAVY = '#091420', TEAL = '#00C9A7', DEEP = '#007A66', MUTED = '#5B6470', RED = '#C9353A', BLUE = '#2559C7', AMBER = '#A86400', LINE = '#C9D0D8';
const FILL = { public: '#E9F7F4', clinical: '#E8F0FD', ward: '#F1F9E8', critical: '#FDECEC', support: '#F1F2F4', staff: '#FFF6E3', core: '#E3E6EA', corridor: '#FFFFFF' };
const KIND = { public: 'Public', clinical: 'Clinics and tests', ward: 'Patient rooms', critical: 'Emergency, ICU, operating', support: 'Stores and services', staff: 'Staff', core: 'Lifts, stairs, toilets' };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const n = v => +v.toFixed(2);

class Sheet {
  constructor(no, title, scale, dir) { Object.assign(this, { no, title, scale, dir, s: [] }); this.k = 1000 / scale; this.ox = 38; this.oy = 158; }
  X(x) { return n(this.ox + x * this.k); } Y(y) { return n(this.oy - y * this.k); }
  raw(t) { this.s.push(t); return this; }
  line(x0, y0, x1, y1, c = NAVY, w = 0.2, dash) { return this.raw(`<line x1="${n(x0)}" y1="${n(y0)}" x2="${n(x1)}" y2="${n(y1)}" stroke="${c}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`); }
  rect(x, y, w, h, f = 'none', c = NAVY, sw = 0.15, more = '') { return this.raw(`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${f}" stroke="${c}" stroke-width="${sw}" ${more}/>`); }
  circ(x, y, r, f = 'none', c = NAVY, sw = 0.15, more = '') { return this.raw(`<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${f}" stroke="${c}" stroke-width="${sw}" ${more}/>`); }
  text(t, x, y, z = 2.2, o = {}) { return this.raw(`<text x="${n(x)}" y="${n(y)}" font-size="${z}" fill="${o.c || NAVY}" text-anchor="${o.a || 'start'}"${o.b ? ' font-weight="700"' : ''}${o.rot ? ` transform="rotate(${o.rot} ${n(x)} ${n(y)})"` : ''}${o.halo ? ' paint-order="stroke" stroke="#fff" stroke-width="0.7" stroke-linejoin="round"' : ''}>${esc(t)}</text>`); }
  poly(pts, c = NAVY, w = 0.25, dash, more = '') { return this.raw(`<polyline points="${pts.map(p => n(p[0]) + ',' + n(p[1])).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''} stroke-linejoin="round" ${more}/>`); }
  // the same in plan metres
  mrect(x0, y0, x1, y1, f, c, sw, more) { return this.rect(this.X(x0), this.Y(y1), (x1 - x0) * this.k, (y1 - y0) * this.k, f, c, sw, more); }
  mpoly(pts, c, w, dash, more) { return this.poly(pts.map(p => [this.X(p[0]), this.Y(p[1])]), c, w, dash, more); }
  mtext(t, x, y, z, o) { return this.text(t, this.X(x), this.Y(y), z, { a: 'middle', ...o }); }
  h(t, x, y) { return this.text(t, x, y, 3.4, { b: 1 }); }
  table(x, y, cols, rows, z = 2.1, rh = 3.6) {
    const w = cols.reduce((s, c) => s + c[1], 0);
    this.rect(x, y, w, rh + 0.4, NAVY, NAVY);
    let cx = x; for (const [t, cw] of cols) { this.text(t, cx + 1, y + rh - 0.9, z, { c: '#fff', b: 1 }); cx += cw; }
    rows.forEach((row, i) => { const yy = y + rh + 0.4 + i * rh; if (i % 2) this.rect(x, yy, w, rh, '#F4F6F8', 'none', 0); cx = x; row.forEach((t, j) => { this.text(t, cx + 1, yy + rh - 1, z); cx += cols[j][1]; }); });
    return this.rect(x, y, w, rh + 0.4 + rows.length * rh, 'none', LINE);
  }
  notes(x, y, lines, z = 2.3, gap = 4) { lines.forEach((t, i) => this.text(t, x, y + i * gap, z)); return this; }
  // a = angle on the sheet in degrees from north; the small teal arrow shows the direction of prayer
  north(x, y) { const a = P3.qibla, s = Math.sin(a * Math.PI / 180), c = -Math.cos(a * Math.PI / 180); this.line(x + 6 * s, y + 6 * c, x + 10 * s, y + 10 * c, DEEP, 0.5).raw(`<path d="M0 -11 L1.3 -8.4 L-1.3 -8.4 Z" fill="${DEEP}" transform="translate(${x} ${y}) rotate(${n(a)})"/>`).text(`Qibla ${a.toFixed(0)}°`, x, y + 10.4, 2.1, { a: 'middle', c: DEEP, b: 1 }); return this.circ(x, y, 6).raw(`<path d="M${x} ${y - 5.5} L${x + 2} ${y + 3} L${x} ${y + 1.4} L${x - 2} ${y + 3} Z" fill="${NAVY}"/>`).text('N', x, y - 7.2, 3, { a: 'middle', b: 1 }); }
  scalebar(x, y) { const u = 5 * this.k; for (let i = 0; i < 4; i++) this.rect(x + i * u, y, u, 1.4, i % 2 ? '#fff' : NAVY); for (let i = 0; i <= 4; i++) this.text(i * 5, x + i * u, y + 4.4, 2, { a: 'middle' }); return this.text('m', x + 4 * u + 3, y + 4.4, 2); }
  svg() {
    const T = 346, f = [];
    const t = new Sheet(); t.s = f;
    t.rect(6, 6, 408, 285, 'none', NAVY, 0.6).line(T, 6, T, 291, NAVY, 0.4);
    f.push(`<image href="${logo}" x="${T + 20}" y="10" width="28" height="28"/>`);
    t.text('Hospital Management System', T + 34, 44, 3.4, { a: 'middle', b: 1 }).text('Hospital building', T + 34, 49, 2.8, { a: 'middle', c: MUTED }).line(T, 54, 414, 54, LINE);
    const kv = [['Sheet', this.title], ['Discipline', this.dir[0].toUpperCase() + this.dir.slice(1)], ['Scale', this.scale ? `1:${this.scale} on A3` : 'As shown, on A3'], ['Units', 'Metres, unless noted'], ['Date', '2026-12-27']];
    kv.forEach(([a, b], i) => { t.text(a, T + 4, 61 + i * 13, 2.2, { c: MUTED }); wrap(b, 30).forEach((l, j) => t.text(l, T + 4, 65.2 + i * 13 + j * 3.4, 2.9, { b: 1 })); });
    t.line(T, 126, 414, 126, LINE);
    // key plan: where this sheet is in the building, and the cut lines
    const f1 = /^Floor (\d)/.exec(this.title), on = this.floors || (f1 ? [+f1[1]] : [1, 2, 3]), k = 0.68, X = x => T + 4 + x * k, Y = y => 152 - y * k, c = B.courtyard, box = (x0, y0, x1, y1, fill) => t.rect(X(x0), Y(y1), (x1 - x0) * k, (y1 - y0) * k, fill, NAVY, 0.2);
    t.text('Key plan', T + 4, 131.5, 2.2, { c: MUTED }); if (this.no[0] !== 'C') { box(0, 0, B.W, B.D, this.part ? '#fff' : '#CFF3EB'); if (this.part) for (const q of this.part) box(...q, '#CFF3EB'); box(c.x0, c.y0, c.x1, c.y1, this.part && this.no === 'A-08' ? '#CFF3EB' : '#fff'); } else box(0, 0, B.W, B.D, '#CFF3EB');
    for (const [q, x, y0, y1] of this.cuts || []) { t.line(X(x), Y(y0), X(x), Y(y1), RED, 0.35, '2 0.8').text(q, X(x) + 0.8, Y(y1) - 0.6, 2.2, { b: 1, c: RED }); }
    for (const i of [1, 2, 3]) t.rect(T + 55, 152 - i * 5.2, 8, 4.4, on.includes(i) ? TEAL : '#fff', NAVY, 0.2).text(i, T + 59, 155.2 - i * 5.2, 2.6, { a: 'middle', b: 1 });
    t.line(T, 158, 414, 158, LINE).text('Revisions of the set', T + 4, 163.5, 2.2, { c: MUTED });
    REVISIONS.reduce((y, r, i) => { t.text(i + 1, T + 4, y, 2.5, { b: 1 }); r.forEach((l, j) => t.text(l, T + 8, y + j * 3.4, 2.3)); return y + r.length * 3.4 + 2.4; }, 169);
    t.line(T, 250, 414, 250, LINE).text('Student concept design. Not for construction.', T + 4, 255.5, 2.3).text('A licensed engineer must check it before any use.', T + 4, 259, 2.3).line(T, 263, 414, 263, LINE).text('Sheet number', T + 4, 269, 2.2, { c: MUTED }).text(this.no, T + 4, 283, 12, { b: 1 });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 297" width="420mm" height="297mm" font-family="Segoe UI, Arial, sans-serif"><rect width="420" height="297" fill="#fff"/>${this.s.join('\n')}${f.join('\n')}</svg>`;
  }
}
const REVISIONS = [['First set: 16 sheets'], ['Storeys of 4.50 m, isolation room,', 'fire, gas, power, roof: 24 sheets'], ['Screens, garden, ways of people', 'and goods: 30 sheets'], ['Smart devices on floor 1:', 'sheets N-01 and N-04']];
const wrap = (t, m) => t.split(' ').reduce((a, w) => { const l = a[a.length - 1]; if (l && (l + ' ' + w).length <= m) a[a.length - 1] = l + ' ' + w; else a.push(w); return a; }, []);
const sheets = [], sheet = (...a) => { const s = new Sheet(...a); sheets.push(s); return s; };
const T = 346;

function grid(g) {
  const y0 = -3.2, r = 2.6;
  B.GX.forEach((x, i) => { g.line(g.X(x), g.Y(B.D) - 13, g.X(x), g.Y(y0), '#9AA3AE', 0.12, '3 1 0.6 1').circ(g.X(x), g.Y(B.D) - 15.6, r, '#fff').text(i + 1, g.X(x), g.Y(B.D) - 14.6, 2.8, { a: 'middle', b: 1 }); });
  B.GY.forEach((y, i) => { const ly = g.Y(y) + (i === 1 || i === 3 ? 1.2 : i === 2 || i === 4 ? -1.2 : 0); g.line(g.X(0) - 13, g.Y(y), g.X(B.W) + 4, g.Y(y), '#9AA3AE', 0.12, '3 1 0.6 1').circ(g.X(0) - 15.6, ly, r, '#fff').text('ABCDEF'[i], g.X(0) - 15.6, ly + 1, 2.8, { a: 'middle', b: 1 }); });
  const dy = g.Y(B.D) - 8;
  B.GX.slice(1).forEach((x, i) => dim(g, g.X(B.GX[i]), dy, g.X(x), dy, x - B.GX[i]));
  dim(g, g.X(0), dy - 3.4, g.X(B.W), dy - 3.4, B.W, 14);
  B.GY.slice(1).forEach((y, i) => dim(g, g.X(0) - 7, g.Y(B.GY[i]), g.X(0) - 7, g.Y(y), y - B.GY[i]));
}
function dim(g, x0, y0, x1, y1, v, off = 0) {
  g.line(x0, y0, x1, y1, MUTED, 0.13); for (const [x, y] of [[x0, y0], [x1, y1]]) g.line(x - 0.7, y + 0.7, x + 0.7, y - 0.7, MUTED, 0.25);
  const t = v.toFixed(2); x0 === x1 ? g.text(t, x0 - 0.7, (y0 + y1) / 2, 2, { a: 'middle', rot: -90, c: MUTED }) : g.text(t, (x0 + x1) / 2 + off, y0 - 0.7, 2, { a: 'middle', c: MUTED });
}
/** Base plan. faint = background for the other disciplines. */
function plan(g, f, faint) {
  const wall = faint ? '#8E97A2' : NAVY;
  for (const m of f.rooms) g.mrect(m.x0, m.y0, m.x1, m.y1, m.garden ? '#DDEFD6' : faint ? '#fff' : FILL[m.kind], 'none', 0);
  const c = B.courtyard; g.mrect(c.x0, c.y0, c.x1, c.y1, faint ? '#F6FAF3' : '#DDEFD6', 'none', 0);
  if (!faint) { if (f.n === 1) garden(g); else P3.garden.trees.forEach(q => tree(g, ...q)); g.mtext(f.n === 1 ? 'Courtyard garden' : 'Open to the garden below', 42, f.n === 1 ? 15.55 : 16.2, 2.4, { c: '#2F5D23' }); }
  for (const m of f.rooms) {
    if (!faint) for (const q of furnish(m)) g.mrect(q.x, q.y, q.x + q.w, q.y + q.h, '#fff', MUTED, 0.12, q.a ? `transform="rotate(${n(q.a)} ${g.X(q.x + q.w / 2)} ${g.Y(q.y + q.h / 2)})"` : '');
    if (!faint) for (const q of furnish(m)) if (q.t === 'bed') q.w > q.h ? g.mrect(q.x + q.w - 0.5, q.y + 0.15, q.x + q.w - 0.1, q.y + q.h - 0.15, '#E3E6EA', MUTED, 0.1) : g.mrect(q.x + 0.15, m.y0 < 14 ? q.y + 0.1 : q.y + q.h - 0.5, q.x + q.w - 0.15, m.y0 < 14 ? q.y + 0.5 : q.y + q.h - 0.1, '#E3E6EA', MUTED, 0.1);
    if (m.stairs) { const y = (m.y0 + m.y1) / 2; for (let x = m.x0 + 1.7; x < m.x1 - 1.2; x += 0.3) g.mpoly([[x, m.y0 + 0.1], [x, m.y1 - 0.1]], MUTED, 0.1); g.mpoly([[m.x0 + 1.7, y], [m.x1 - 1.3, y]], wall, 0.3); }
    if (m.lifts) for (const x of m.lifts) { g.mrect(x - 1.15, m.y0 + 0.2, x + 1.15, m.y1 - 0.15, '#fff', MUTED, 0.15); g.mpoly([[x - 1.15, m.y0 + 0.2], [x + 1.15, m.y1 - 0.15]], MUTED, 0.1); g.mpoly([[x + 1.15, m.y0 + 0.2], [x - 1.15, m.y1 - 0.15]], MUTED, 0.1); }
    const b = bath(m); if (b) { const p = b.door[0] === b.x0 || b.door[0] === b.x1; const pts = p ? (b.door[0] === b.x0 ? [[b.x0, b.y0], [b.x0, b.y1], [b.x1, b.y1]] : [[b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]]) : [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1]]; g.mpoly(pts, wall, 0.35); const [x, y, w] = b.door; g.mpoly(p ? [[x, y - w / 2], [x, y + w / 2]] : [[x - w / 2, y], [x + w / 2, y]], '#fff', 0.5); }
  }
  for (const w of B.walls(f)) { const t = (w.ext ? B.EXT : B.WALL) * g.k; g.line(g.X(w.x0), g.Y(w.y0), g.X(w.x1), g.Y(w.y1), wall, faint ? 0.45 : t); }
  for (const w of B.windows(f)) { const a = w.h ? [w.x - w.w / 2, w.y, w.x + w.w / 2, w.y] : [w.x, w.y - w.w / 2, w.x, w.y + w.w / 2]; g.line(g.X(a[0]), g.Y(a[1]), g.X(a[2]), g.Y(a[3]), '#fff', faint ? 0.3 : 0.9).line(g.X(a[0]), g.Y(a[1]), g.X(a[2]), g.Y(a[3]), faint ? '#8E97A2' : BLUE, 0.2); }
  if (!faint) for (const m of f.rooms) for (const [x, y, w] of m.doors) if (m.lifts) g.mpoly([[x - w / 2, y], [x + w / 2, y]], MUTED, 0.3); else door(g, m, x, y, w);
}
/** The courtyard garden, the same on every scale. */
function garden(g) {
  const q = P3.garden, c = B.courtyard, s = q.square; g.mrect(c.x0, c.y0, c.x1, c.y1, '#F3EDE1', 'none', 0);
  for (const b of q.green) g.mrect(...b, '#CFE6C3', '#5E9A4C', 0.12); q.surfaces.forEach((b, i) => g.mrect(...b.slice(0, 4), ['#DDD6C8', '#E9DDBE', '#D9BE98'][i], 'none', 0));
  g.raw(`<path d="${P3.star.map(([x, y], i) => (i ? 'L' : 'M') + g.X(s.x + (x - 0.5) / P3.STAR * s.r) + ' ' + g.Y(s.y + (y - 0.5) / P3.STAR * s.r)).join(' ')} Z" fill="#fff" stroke="${DEEP}" stroke-width="0.25"/>`);
  for (const b of q.raised) g.mrect(...b, '#9CCB86', '#7A5B3A', 0.35); for (const b of q.benches) g.mrect(...b, '#B98D5A', '#7A5B3A', 0.12); g.mpoly([q.rail.slice(0, 2), q.rail.slice(2)], NAVY, 0.4); for (const t of q.trees) tree(g, ...t);
}
/** Screens as a thin line in front of the outside wall. */
function screenLines(g, f) { for (const s of P3.screens(f)) { const o = P3.OUT, a = s.side === 'south' ? [[s.x - s.w / 2, -o], [s.x + s.w / 2, -o]] : [[s.x + (s.side === 'west' ? -o : o), s.y - s.w / 2], [s.x + (s.side === 'west' ? -o : o), s.y + s.w / 2]]; g.mpoly(a, '#A8743A', 0.7, '1 0.35'); } }
function tree(g, x, y, r) { g.circ(g.X(x), g.Y(y), r * g.k, '#C5E3B8', '#5E9A4C', 0.15).circ(g.X(x), g.Y(y), 0.4, '#5E9A4C', 'none'); }
function door(g, m, x, y, w) {
  const h = y === m.y0 || y === m.y1, into = h ? (y === m.y0 ? 1 : -1) : (x === m.x0 ? 1 : -1), parts = w > 1.25 ? [[-1, w / 2], [1, w / 2]] : [[-1, w]];
  for (const [side, l] of parts) {
    const hx = h ? x + side * w / 2 : x, hy = h ? y : y + side * w / 2, ex = h ? hx : x + into * l, ey = h ? y + into * l : hy, cx = h ? hx - side * l : x, cy = h ? y : hy - side * l;
    const sweep = h ? (into * side > 0 ? 0 : 1) : (into * side > 0 ? 1 : 0);
    g.raw(`<path d="M${g.X(hx)} ${g.Y(hy)} L${g.X(ex)} ${g.Y(ey)} A${n(l * g.k)} ${n(l * g.k)} 0 0 ${sweep} ${g.X(cx)} ${g.Y(cy)}" fill="none" stroke="${MUTED}" stroke-width="0.15"/>`);
  }
}
const numbered = f => f.rooms.filter(m => m.kind !== 'corridor');
const label = (g, m, extra, z = 2.1) => {
  if (m.kind === 'corridor') return;
  const w = (m.x1 - m.x0) * g.k, lines = wrap(m.name, Math.max(7, Math.floor(w / (z * 0.53)))), cx = (m.x0 + m.x1) / 2;
  let y = g.Y((m.y0 + m.y1) / 2) - (lines.length - 1) * 1.3; if (/Riser/.test(m.name)) return g.text('Riser', g.X(cx) + 0.7, g.Y(16.2), 1.7, { a: 'middle', rot: -90 });
  lines.forEach((l, i) => g.text(l, g.X(cx), y + i * 2.6, z, { a: 'middle', b: 1, halo: 1 }));
  (extra || []).forEach((l, i) => g.text(l, g.X(cx), y + (lines.length + i) * 2.6, 1.9, { a: 'middle', c: MUTED, halo: 1 }));
};

// ---------- Architectural ----------
for (const f of B.floors) {
  const g = sheet(`A-0${f.n}`, `${f.name} plan`, 250, 'architectural');
  g.cuts = [['A', 42, -2, 29]].concat(f.n === 2 ? [['B', 38.5, 17, 29]] : []); for (const [t, x, y0, y1] of g.cuts) for (const y of [y0 + (t === 'B' ? 0 : 0), y1 - 0.6]) if (!(t === 'B' && y < 20)) g.mpoly([[x, y - 0.7], [x, y + 0.7]], RED, 0.5).mtext(t, x + 0.7, y - 0.3, 2.6, { b: 1, c: RED });
  grid(g); plan(g, f); screenLines(g, f); for (const m of f.rooms) label(g, m, [B.area(m).toFixed(1) + ' m²']);
  for (const m of f.rooms.filter(k => k.kind === 'corridor' && /North|South/.test(k.name))) g.mtext(`${m.name} - ${(m.y1 - m.y0 - B.WALL).toFixed(2)} m clear`, 43, (m.y0 + m.y1) / 2 - 0.2, 2, { c: MUTED });
  if (f.n === 1) { g.mtext('MAIN ENTRANCE', 3.5, -1.8, 2.4, { b: 1, c: DEEP }); g.mtext('AMBULANCE', 52.5, -1.8, 2.4, { b: 1, c: RED }); }
  g.h(`${f.name}: ${f.use}`, 14, 176);
  const rows = numbered(f).map(m => [m.id, m.name, B.area(m).toFixed(1), m.db ? `${m.db}, ${m.beds || 1} ${m.or ? 'table' : m.beds > 1 ? 'beds' : 'bed'}` : KIND[m.kind]]);
  const half = Math.ceil(rows.length / 2), cols = [['Room', 15], ['Name', 41], ['m²', 12], ['Use', 41]];
  g.table(14, 180, cols, rows.slice(0, half)).table(128, 180, cols, rows.slice(half));
  g.h('Colours', 244, 183); Object.keys(KIND).forEach((k, i) => g.rect(244, 187 + i * 6, 7, 4, FILL[k]).text(KIND[k], 253, 190.2 + i * 6, 2.4));
  g.scalebar(244, 236).north(330, 192);
  const total = f.rooms.reduce((s, m) => s + (m.garden ? 0 : B.area(m)), 0);
  g.line(244, 230.5, 251, 230.5, '#A8743A', 0.7, '1 0.35').text('Screen, sheet A-07', 253, 231.3, 2.4); g.notes(244, 250, [`Indoor area ${total.toFixed(0)} m². Courtyard ${B.area(B.courtyard).toFixed(0)} m².`, `Outside walls 0.30 m, inside walls 0.20 m, storey ${B.STOREY.toFixed(2)} m.`, 'Room numbers and bed counts are the ones in the HMS database.', ...(f.n === 2 ? ['B-203 and B-204 are two bays of 3 beds each. The isolation room is not in the database.'] : []), 'Door positions follow the distances of the HMS hospital map.'], 2.3, 3.6);
}
/** A screen of w x h metres as one path, k mm for a metre. Not an SVG pattern: printing turns a pattern into a very large picture. */
function lattice(g, x, y, w, h, k) {
  const t = P3.TILE * k, nx = Math.round(w / P3.TILE), ny = Math.round(h / P3.TILE), in01 = (v, m) => Math.min(m, Math.max(0, v)), d = [`M0 0H${n(nx * t)}V${n(ny * t)}H0Z`], hole = (p, i, j) => d.push(p.map(([a, b], q) => (q ? 'L' : 'M') + n(in01(a + i, nx) * t) + ' ' + n(in01(b + j, ny) * t)).join('') + 'Z');
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { hole(P3.cross, i, j); if (i < nx && j < ny) hole(P3.star, i, j); }
  g.raw(`<path transform="translate(${n(x)} ${n(y)})" fill-rule="evenodd" fill="#A8743A" d="${d.join('')}"/>`).rect(x, y, w * k, h * k, 'none', '#8A5A2B', 0.25);
}
const hatchMark = (g, x, y, r) => g.raw(`<path d="M${n(x - r)} ${n(y - r * 0.8)} L${n(x + r)} ${n(y - r * 0.8)} L${n(x)} ${n(y + r)} Z" fill="${RED}" stroke="#fff" stroke-width="0.3"/>`);
{ // section and elevation
  const g = sheet('A-04', 'South elevation and section', 0, 'architectural'); g.k = 4; const F = B.STOREY, H = 3 * F;
  const base = 110, ex = x => 38 + x * 4, ey = z => base - z * 4;
  g.h('South elevation, 1:250', 14, 24); for (const [, x0, , x1, , h] of B.roofUnits) if (h > 1.1) g.rect(ex(x0), ey(H + h), (x1 - x0) * 4, h * 4, '#E3E8EE', NAVY, 0.2); g.rect(ex(0), ey(H + 1.1), 280, (H + 1.1) * 4, '#F7F8FA', NAVY, 0.35); g.line(14, base, 338, base, NAVY, 0.7);
  for (let i = 0; i <= 3; i++) g.line(ex(0) - 14, ey(i * F), ex(70), ey(i * F), MUTED, 0.13, '2 1').text(`+${(i * F).toFixed(2)}`, ex(0) - 23, ey(i * F) - 0.8, 2.3);
  B.floors.forEach((f, i) => { for (const w of B.windows(f)) if (w.h && w.y === 0) { g.rect(ex(w.x - w.w / 2), ey(i * F + 2.8), w.w * 4, 1.9 * 4, '#DCE9FB', BLUE, 0.2); for (let k = 0; k < 3; k++) if (!i) g.line(ex(w.x - w.w / 2) - 1, ey(i * F + 2.95) - k * 0.001, ex(w.x + w.w / 2) + 1, ey(i * F + 2.95), NAVY, 0.6); } });
  g.cuts = [['A', 42, -2, 29]]; B.floors.forEach((f, i) => { for (const s of P3.screens(f)) if (s.side === 'south') { lattice(g, ex(s.x - s.w / 2), ey(i * F + s.z1), s.w, s.z1 - s.z0, 4); if (s.hatch) hatchMark(g, ex(s.x), ey(i * F + 1.8), 1.7); } });
  g.rect(ex(2.3), ey(2.8), 9.6, 11.2, '#CFF3EB', NAVY, 0.25).rect(ex(0.5), ey(3.3), 24, 1.6, TEAL, NAVY).text('HOSPITAL', ex(35), ey(H + 0.2), 3.2, { a: 'middle', b: 1, c: DEEP }).text('Main entrance', ex(3.5), base + 4, 2.3, { a: 'middle' });
  g.rect(ex(51.3), ey(2.8), 9.6, 11.2, '#FBDCDC', NAVY, 0.25).rect(ex(48), ey(3.5), 36, 1.6, RED, NAVY).text('EMERGENCY', ex(52.5), ey(3.17), 1.7, { a: 'middle', b: 1, c: '#fff' }).text('Ambulance entrance', ex(52.5), base + 4, 2.3, { a: 'middle' });
  const k = 6, b2 = 236, sx = y => 80 + y * k, sy = z => b2 - z * k;
  g.h('Section A-A through the courtyard at grid 7, looking west, 1:167', 14, 134); g.line(30, b2, 300, b2, NAVY, 0.7);
  // behind the courtyard: its west wall, with the stair and lift heads on the roof
  for (const [t, , y0, , y1, h] of B.roofUnits) if (/head/.test(t)) g.rect(sx(y0), sy(H + h), (y1 - y0) * k, h * k, '#EEF1F4', MUTED, 0.2); g.rect(sx(B.GY[2]), sy(H), (B.GY[3] - B.GY[2]) * k, H * k, '#F7F8FA', MUTED, 0.2);
  for (const y of [0, B.GY[2] - 0.2, B.GY[3], B.D - 0.2]) g.rect(sx(y), sy(H + 1.1), 0.2 * k, 1.1 * k, '#C9D0D8', NAVY, 0.2);
  const cut = [0, 1, 3, 4].map(i => [B.GY[i], B.GY[i + 1]]);
  for (let i = 0; i < 3; i++) for (const [a, b] of cut) {
    const f = B.floors[i], m = f.rooms.find(q => q.x0 <= 41.9 && q.x1 >= 41.9 && Math.abs(q.y0 - a) < .01 && Math.abs(q.y1 - b) < .01);
    g.rect(sx(a), sy(i * F + F), (b - a) * k, F * k, FILL[m.kind], NAVY, 0.3).rect(sx(a), sy(i * F + F), (b - a) * k, 0.3 * k, '#9AA3AE', NAVY, 0.2);
    g.line(sx(a), sy(i * F + 3), sx(b), sy(i * F + 3), MUTED, 0.2, '1.5 0.8');
    wrap(b - a > 5 ? m.name : 'Corridor', 16).forEach((l, j) => g.text(l, sx((a + b) / 2), sy(i * F + 1.8) + j * 3, b - a > 5 ? 2.6 : 2, { a: 'middle', b: 1 }));
    if (b - a > 5) g.line(sx(a === 0 ? 0 : 27), sy(i * F + 2.8), sx(a === 0 ? 0 : 27), sy(i * F + 0.9), '#7FB0F5', 1.1); else g.line(sx(a > 10 ? a : b), sy(i * F + 3), sx(a > 10 ? a : b), sy(i * F + 0.2), '#7FB0F5', 1.1);
  }
  for (const y of B.GY) g.rect(sx(y) - 0.25 * k, b2, 0.5 * k, 1.2 * k, '#C9D0D8', NAVY, 0.2); for (const y of B.GY) g.rect(sx(y) - 4, sy(-1.2), 8, 0.5 * k, '#C9D0D8', NAVY, 0.2);
  for (const [y, r] of [[13.5, 1.35]]) g.line(sx(y), b2, sx(y), sy(2.4), '#7A5B3A', 1).circ(sx(y), sy(3.4), r * k, '#C5E3B8', '#5E9A4C');
  g.text('Courtyard', sx(13.5), sy(6.5), 3, { a: 'middle', b: 1, c: '#2F5D23' }).text('daylight to both corridors', sx(13.5), sy(5.8), 2.3, { a: 'middle', c: '#2F5D23' });
  for (let i = 0; i <= 3; i++) g.line(58, sy(i * F), 78, sy(i * F), MUTED, 0.15).text(`+${(i * F).toFixed(2)}`, 48, sy(i * F) - 0.8, 2.4);
  g.notes(14, 262, ['Ideas taken from built hospitals: a planted courtyard that brings daylight to the corridors, a public side that is separate from the emergency side,', 'operating rooms on the quiet top floor, and nurse stations next to the patient rooms. The plan itself is original.', `Storey ${F.toFixed(2)} m: 0.06 m floor finish, 0.70 m beam, ${(F - 3.76).toFixed(2)} m for ducts, pipes and cables, and 3.00 m clear below the ceiling (dashed). Screens on floors 2 and 3, sheet A-07. Red triangle: opens for the fire service.`]);
}

// ---------- Structural ----------
const inner = (x, y) => !(y > 9.3 && y < 17.7);
// The walls of the lift and stair core stand in for the two columns of grid 5 between rows C and D.
const columns = B.GX.flatMap((x, i) => B.GY.map((y, j) => ({ x, y, i, j }))).filter(c => !(c.i === 4 && (c.j === 2 || c.j === 3)));
const span = (a, i) => [(i ? a[i] - a[i - 1] : 0) / 2, (i < a.length - 1 ? a[i + 1] - a[i] : 0) / 2];
const LOAD = 12, SOIL = 200;                                                     // kN/m2 service load per level, kPa allowed on the soil
for (const c of columns) {
  const [l, r2] = span(B.GX, c.i), [dn, up] = span(B.GY, c.j), side = c.x > 30 && c.x < 54;
  const low = side && c.j === 3 ? 0 : dn, high = side && c.j === 2 ? 0 : up;       // no slab over the courtyard
  c.a = (l + r2) * (low + high); c.kn = c.a * LOAD * 3; c.need = c.kn / SOIL; c.side = Math.max(1.2, Math.ceil(Math.sqrt(c.need) * 10) / 10);
}
{
  const g = sheet('S-01', 'Foundation plan', 250, 'structural'); grid(g);
  for (const w of B.walls(B.floors[0])) if (w.ext) g.line(g.X(w.x0), g.Y(w.y0), g.X(w.x1), g.Y(w.y1), LINE, 1.2);
  // Two rows are only 2.85 m apart, so they share one combined footing.
  const pads = [], at = (i, j) => columns.find(c => c.i === i && c.j === j);
  B.GX.forEach((x, i) => {
    for (const j of [0, 5]) { const c = at(i, j); pads.push({ x, y: c.y, w: c.side, h: c.side, kn: c.kn, t: 0.5, n: 1 }); }
    if (i === 4) { for (const j of [1, 4]) { const c = at(i, j); pads.push({ x, y: c.y, w: c.side, h: c.side, kn: c.kn, t: 0.5, n: 1 }); } pads.push({ x: 26.8, y: 13.5, w: 7.4, h: 9.4, kn: 2 * 7 * 5.5 * LOAD * 3, t: 0.7, n: 3 }); return; }
    for (const [a, b] of [[1, 2], [3, 4]]) { const p = at(i, a), q = at(i, b), need = p.need + q.need, h = 4.2, w = Math.max(1.4, Math.ceil(need / h * 10) / 10); pads.push({ x, y: (p.y + q.y) / 2, w, h, kn: p.kn + q.kn, t: 0.6, n: 2 }); }
  });
  const types = {}; for (const p of pads) { const k = `${p.w.toFixed(1)}x${p.h.toFixed(1)}`; (types[k] = types[k] || []).push(p); }
  const list = Object.entries(types).sort((a, b) => a[1][0].n - b[1][0].n || a[1][0].w - b[1][0].w);
  list.forEach(([, ps], i) => { for (const p of ps) { p.tag = 'F' + (i + 1); g.mrect(p.x - p.w / 2, p.y - p.h / 2, p.x + p.w / 2, p.y + p.h / 2, p.n > 1 ? '#DCEFEA' : '#E8EDF3', NAVY, 0.25, 'stroke-dasharray="1.2 0.6"'); } });
  for (const p of pads) g.text(p.tag, g.X(p.x + (p.n === 3 ? 0 : p.w / 2)) + 0.6, p.n === 3 ? g.Y(13.5) : g.Y(p.y + p.h / 2) - 0.6, 2.1, { b: 1, halo: 1 });
  for (const c of columns) g.mrect(c.x - 0.25, c.y - 0.25, c.x + 0.25, c.y + 0.25, NAVY);
  B.GX.slice(1).forEach((x, i) => B.GY.forEach(y => g.mpoly([[B.GX[i] + 0.25, y], [x - 0.25, y]], MUTED, 0.25)));
  g.h('Footing schedule', 14, 178); g.table(14, 182, [['Type', 12], ['Size (m)', 24], ['Depth (m)', 18], ['Number', 16], ['Highest load (kN)', 30], ['Soil pressure (kPa)', 32]], list.map(([k, ps], i) => { const m = Math.max(...ps.map(p => p.kn)); return ['F' + (i + 1), k, ps[0].t.toFixed(2), ps.length, m.toFixed(0), (m / (ps[0].w * ps[0].h)).toFixed(0)]; }));
  const vol = pads.reduce((s, p) => s + p.w * p.h * p.t, 0);
  g.h('Basis', 160, 178).notes(160, 184, [`Load ${LOAD} kN/m² per level (slab, finishes, walls and people), 3 levels.`, `Allowed soil pressure ${SOIL} kPa. This is an assumption: a soil test must confirm it.`, 'Load on a column = its floor area x load x levels. Footing area = load / soil pressure.', 'Columns 0.50 x 0.50 m, concrete C35, steel B500B, cover 50 mm in the ground.', 'Tie beams 0.30 x 0.60 m on every grid line. Bottom of footings at -1.70 m.', `Concrete in footings: about ${vol.toFixed(0)} m³. Columns: ${columns.length} per floor.`]); g.scalebar(244, 236).north(330, 192);
  g.text('Earthquake and wind forces are not in this calculation.', 160, 214, 2.4, { b: 1, c: RED });
}
{
  const g = sheet('S-02', 'Floor framing, floors 2, 3 and roof', 250, 'structural'); grid(g);
  g.mrect(0, 0, B.W, B.D, '#F4F6F8', NAVY, 0.4); const c = B.courtyard; g.mrect(c.x0, c.y0, c.x1, c.y1, '#fff', NAVY, 0.4); g.mpoly([[c.x0, c.y0], [c.x1, c.y1]], LINE, 0.2).mpoly([[c.x0, c.y1], [c.x1, c.y0]], LINE, 0.2).mtext('Open courtyard', 42, 13.3, 2.8, { b: 1, halo: 1 });
  for (const m of B.floors[1].rooms) if (m.lifts || m.stairs || /Riser/.test(m.name)) { g.mrect(m.x0, m.y0, m.x1, m.y1, '#fff', NAVY, 0.3).mpoly([[m.x0, m.y0], [m.x1, m.y1]], MUTED, 0.15); }
  const beam = (a, b, t) => g.mpoly([a, b], t === 'B1' ? DEEP : BLUE, t === 'B1' ? 1 : 0.7);
  B.GX.forEach(x => B.GY.slice(1).forEach((y, j) => { if (j === 2 && x > 25 && x < 54) return; beam([x, B.GY[j]], [x, y], j === 2 ? 'B1' : 'B2'); }));
  B.GY.forEach((y, j) => j === 1 ? beam([0, y], [63, y], 'B1') : j === 2 || j === 3 ? [[0, 23.85], [30, B.W]].forEach(([a, b]) => beam([a, y], [b, y], 'B1')) : beam([0, y], [B.W, y], 'B1'));
  for (const q of [[23.85, 9.3, 30, 17.7], [63, 6, 70, 9.6]]) g.mrect(...q, 'none', '#7A5B3A', 1).text('W1', g.X(q[0]) + 1.6, g.Y(q[3]) + 3.6, 2.4, { b: 1, halo: 1 });
  for (const q of columns) g.mrect(q.x - 0.25, q.y - 0.25, q.x + 0.25, q.y + 0.25, NAVY);
  for (const [x, y] of [[3.5, 3.4], [38.5, 23.6], [66.5, 13.5], [10.5, 13.5]]) g.poly(y === 13.5 ? [[g.X(x) - 6, g.Y(y)], [g.X(x) + 6, g.Y(y)]] : [[g.X(x), g.Y(y) - 6], [g.X(x), g.Y(y) + 6]], NAVY, 0.2).text('S1', g.X(x) + 1, g.Y(y) - 1, 2.4, { b: 1, halo: 1 });
  g.h('Schedule', 14, 178); g.table(14, 182, [['Mark', 13], ['Part', 34], ['Size (m)', 30], ['Longest span', 24]], [['B1', 'Main beam', '0.40 x 0.70', '8.40 m'], ['B2', 'Beam between rows', '0.30 x 0.60', B.GY[1].toFixed(2) + ' m'], ['S1', 'Solid slab', '0.22 thick', '7.00 m'], ['C1', 'Column', '0.50 x 0.50', B.STOREY.toFixed(2) + ' m high'], ['W1', 'Lift and stair walls', '0.25 thick', '-']]);
  const slab = 3 * (B.W * B.D - B.area(c)) * 0.22; g.h('Notes', 130, 178).notes(130, 184, ['Concrete C35, steel B500B. Fire resistance 120 minutes.', 'Beam depth is span / 12 for 8.40 m, slab thickness is span / 32.', 'Lift and stair walls carry the side forces.', 'Ducts pass below the beams, see sheet A-06.', `Slab concrete for the three levels: about ${slab.toFixed(0)} m³.`]);
  g.line(130, 212, 142, 212, DEEP, 1).text('B1', 144, 213, 2.4).line(152, 212, 164, 212, BLUE, 0.7).text('B2', 166, 213, 2.4); g.scalebar(244, 236).north(330, 192);
}

// ---------- Electrical ----------
const LUX = { public: 200, clinical: 500, ward: 300, critical: 1000, support: 200, staff: 500, core: 150, corridor: 200 };
const LW = { public: 6, clinical: 10, ward: 7, critical: 14, support: 6, staff: 9, core: 5, corridor: 6 }, PW = { public: 10, clinical: 60, ward: 25, critical: 90, support: 20, staff: 30, core: 5, corridor: 5 };
const priority = m => /Server|Network/.test(m.name) || m.kind === 'critical' ? 'UPS' : m.kind === 'ward' || m.kind === 'corridor' || m.kind === 'core' || /Laboratory|Blood|Pharmacy|station/.test(m.name) ? 'GEN' : 'NORMAL';
const PC = { UPS: RED, GEN: AMBER, NORMAL: BLUE };
const loads = f => { const o = { UPS: 0, GEN: 0, NORMAL: 0 }; for (const m of f.rooms) if (!m.garden) o[priority(m)] += B.area(m) * (LW[m.kind] + (/Server/.test(m.name) ? 250 : /Network/.test(m.name) ? 100 : /Radiology/.test(m.name) ? 500 : PW[m.kind])) / 1000; return o; };
// The three emergency branches and the size of the machines, for sheets E-01 and E-04. Sizes are the next standard ones.
const next = (v, list) => list.find(q => q >= v), BREAKER = [32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 400, 630, 800, 1000, 1250, 1600];
const power = (() => {
  const L = B.floors.map(loads), sum = k => L.reduce((s, o) => s + o[k], 0) * 0.7, ac = 3 * (B.W * B.D - B.area(B.courtyard)) * 0.055, plant = 45;
  const life = B.floors.flatMap(f => f.rooms).filter(m => m.kind === 'corridor' || m.kind === 'core').reduce((s, m) => s + B.area(m) * LW[m.kind], 0) / 1000 * 0.7 + 5;     // way-out lights, and 5 kW for the fire alarm and door magnets
  const p = { ups: sum('UPS'), gen: sum('GEN'), normal: sum('NORMAL'), ac, plant, life }; p.critical = p.ups + p.gen - (life - 5); p.equipment = ac / 2 + plant; p.essential = p.life + p.critical + p.equipment; p.total = p.essential + p.normal + ac / 2;
  p.kva = kw => kw / 0.9 / 0.8; p.amps = kw => kw / 0.9 / (Math.sqrt(3) * 0.4); p.breaker = kw => next(p.amps(kw) * 1.1, BREAKER);
  p.transformer = next(p.kva(p.total), [400, 500, 630, 800, 1000, 1250]); p.generator = next(p.kva(p.essential), [200, 250, 300, 350, 400, 500]); p.upsSize = next(p.kva(p.ups), [20, 30, 40, 60, 80, 100, 120]);
  return p;
})();
for (const f of B.floors) {
  const g = sheet(`E-0${f.n}`, `${f.name} lighting and power`, 250, 'electrical'); grid(g); plan(g, f, true);
  let ci = 0, lamps = 0, socks = 0;
  g.mpoly([[29.5, 16], [29.5, 19], [61.7, 19], [61.7, 8], [22.3, 8], [22.3, 19], [29.5, 19]], '#8A5CD0', 0.7, '2 0.7'); g.mpoly([[61.7, 19], [63, 19]], '#8A5CD0', 0.7, '2 0.7');
  for (const m of f.rooms) {
    if (m.garden) continue;
    const w = m.x1 - m.x0, h = m.y1 - m.y0, cor = m.kind === 'corridor', p = PC[priority(m)];
    const nx = Math.max(1, Math.round(w / (cor ? 3.5 : 2.8))), ny = Math.max(1, Math.round(h / (cor ? 3.5 : 2.8)));
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = m.x0 + w * (i + 0.5) / nx, y = m.y0 + h * (j + 0.5) / ny; g.mrect(x - 0.3, y - 0.3, x + 0.3, y + 0.3, '#FFF3C4', '#8A6A00', 0.18); lamps++; }
    if (cor || /Riser|stairs/.test(m.name)) continue;
    const sk = (x, y) => { g.circ(g.X(x), g.Y(y), 0.65, p, 'none'); socks++; };
    const top = m.y0 > 14; for (let x = m.x0 + 0.9; x < m.x1 - 0.4; x += m.kind === 'critical' ? 1.4 : 2.6) sk(x, top ? m.y1 - 0.35 : m.y0 + 0.35);
    if (h > 5) { sk(m.x0 + 0.35, (m.y0 + m.y1) / 2 + 0.4); sk(m.x1 - 0.35, (m.y0 + m.y1) / 2 + 0.4); }
    const dd = m.doors[0]; if (dd) { const hz = dd[1] === m.y0 || dd[1] === m.y1, sx = hz ? dd[0] + dd[2] / 2 + 0.4 : dd[0] + (dd[0] === m.x0 ? 0.4 : -0.4), sy = hz ? dd[1] + (dd[1] === m.y0 ? 0.4 : -0.4) : dd[1] + dd[2] / 2 + 0.4; g.text('S', g.X(sx), g.Y(sy) + 0.7, 2.2, { a: 'middle', b: 1 }); }
    ci++; label(g, m, [w < 3 ? `C${ci}` : `${LUX[m.kind]} lx - C${ci}`], 1.9);
  }
  const db = f.n === 1 ? [66, 16.6] : [29.5, 15.4]; g.mrect(db[0] - 0.7, db[1] - 0.35, db[0] + 0.7, db[1] + 0.35, NAVY).text(f.n === 1 ? 'MDB' : `DB-${f.n}`, g.X(db[0]) + 3.4, g.Y(db[1]) + 0.8, 2.1, { b: 1, halo: 1 });
  g.h('Load estimate', 14, 178); const L = loads(f), rows = [['UPS + generator', L.UPS], ['Generator', L.GEN], ['Normal supply', L.NORMAL]];
  g.table(14, 182, [['Supply', 34], ['Connected (kW)', 26], ['Diversity', 18], ['Demand (kW)', 24]], [...rows.map(([a, v]) => [a, v.toFixed(0), '0.70', (v * 0.7).toFixed(0)]), ['Total', (L.UPS + L.GEN + L.NORMAL).toFixed(0), '', ((L.UPS + L.GEN + L.NORMAL) * 0.7).toFixed(0)]]);
  g.text(`On this sheet: ${lamps} LED panels, ${socks} double sockets, ${ci} circuits.`, 14, 208, 2.4);
  if (f.n === 1) { g.notes(14, 214, [`Building demand ${power.total.toFixed(0)} kW: light and sockets, cooling (55 W/m²), lifts and plant (${power.plant} kW).`, `Transformer: ${power.transformer} kVA (80% load, power factor 0.9).`, `Two generators of ${power.generator} kVA. One carries all emergency loads, the other is spare.`, 'The whole system is on sheet E-04.']); }
  g.h('Symbols', 140, 178); const key = [['<rect x="0" y="0" width="2.4" height="2.4" fill="#FFF3C4" stroke="#8A6A00" stroke-width="0.18"/>', 'LED panel 0.6 x 0.6 m'], [`<circle cx="1.2" cy="1.2" r="0.8" fill="${RED}"/>`, 'Double socket, UPS + generator'], [`<circle cx="1.2" cy="1.2" r="0.8" fill="${AMBER}"/>`, 'Double socket, generator'], [`<circle cx="1.2" cy="1.2" r="0.8" fill="${BLUE}"/>`, 'Double socket, normal supply'], ['<text x="0.4" y="2.2" font-size="2.6" font-weight="700">S</text>', 'Light switch'], ['<line x1="-1" y1="1.2" x2="4" y2="1.2" stroke="#8A5CD0" stroke-width="0.7" stroke-dasharray="2 0.7"/>', 'Cable tray above the corridor'], [`<rect x="0" y="0.4" width="3" height="1.6" fill="${NAVY}"/>`, 'Distribution board']];
  key.forEach(([s, t], i) => g.raw(`<g transform="translate(141 ${182 + i * 5.2})">${s}</g>`).text(t, 147, 184.2 + i * 5.2, 2.4));
  g.h('Notes', 140, 224).notes(140, 230, ['lx = light level for the room. C = circuit number.', 'Operating rooms and ICU: isolated power (IT system) with an alarm.', 'All other sockets have 30 mA earth-leakage protection.', 'Exit signs and emergency lights: sheets F-01 to F-03.']); g.scalebar(244, 236).north(330, 192);
}

// ---------- Mechanical ----------
const DIRTY = /Toilets|Ensuite|Cleaner|Dirty/;                                              // air is only taken out
const ACH = m => m.or ? 20 : m.kind === 'critical' || m.iso || m.name === 'Anteroom' ? 12 : DIRTY.test(m.name) ? 10 : { public: 6, clinical: 6, ward: 6, support: 4, staff: 4, core: 2, corridor: 4 }[m.kind];
const flow = m => B.area(m) * 3 * ACH(m) / 3.6;                                          // l/s, 3 m ceiling
for (const f of B.floors) {
  const g = sheet(`M-0${f.n}`, `${f.name} air conditioning, water and gases`, 250, 'mechanical'); grid(g); plan(g, f, true);
  const DUCT = '#3E7BFA', west = f.n === 3 ? 15 : 2.5; let sup = 0;               // no ducts over the open roof garden
  g.mpoly([[29.5, 16.5], [29.5, 18.6], [22, 18.6], [22, 8.4], [62, 8.4], [62, 18.6], [29.5, 18.6]], DUCT, 2, null, 'opacity="0.35"'); g.mpoly([[22, 18.6], [west, 18.6]], DUCT, 1.4, null, 'opacity="0.35"'); g.mpoly([[22, 8.4], [west, 8.4]], DUCT, 1.4, null, 'opacity="0.35"');
  const wet = [];
  for (const m of f.rooms) {
    if (m.garden || /Riser|stairs|lifts/.test(m.name)) continue;
    const q = flow(m), cx = (m.x0 + m.x1) / 2, cy = (m.y0 + m.y1) / 2; if (!DIRTY.test(m.name)) sup += q;
    if (m.kind !== 'corridor') {
      const k = Math.max(1, Math.min(4, Math.round(q / 220))), w = m.x1 - m.x0, main = cy > 13.5 ? 18.6 : 8.4;
      const north = m.y0 >= 20, south = m.y1 <= 6.8, yd = m.iso ? cy : m.y1 - m.y0 < 4 ? cy - 0.95 : north ? cy + 1.7 : south ? cy - 1.7 : cy + Math.min(2, (m.y1 - m.y0) / 2 - 0.9);
      const xs = Array.from({ length: k }, (_, i) => m.iso ? m.x1 - 1.2 : m.x0 + w * (i + 0.5) / k);
      if (/Toilets/.test(m.name)) { g.mrect(28.6, 13.1, 29.2, 13.7, '#fff', '#7A5B3A', 0.3); g.mpoly([[28.6, 13.1], [29.2, 13.7]], '#7A5B3A', 0.2); }
      else if (!DIRTY.test(m.name)) for (const x of xs) {
        if (m.x0 >= 63 || (m.x0 >= 54 && !north && !south)) g.mpoly([[62, Math.min(18.6, Math.max(8.4, yd))], [62, yd], [x, yd]], DUCT, 0.5); else if (m.id.includes('LOB') || m.id.includes('LOU')) { g.mpoly([[x, 18.6], [x, 16]], DUCT, 0.5); g.mrect(x - 0.35, 15.6, x + 0.35, 16.3, '#DCE9FB', DUCT, 0.25); g.mpoly([[x, 8.4], [x, 11]], DUCT, 0.5); g.mrect(x - 0.35, 10.7, x + 0.35, 11.4, '#DCE9FB', DUCT, 0.25); continue; } else g.mpoly(x < west ? [[west, main], [west, yd], [x, yd]] : [[x, main], [x, yd]], DUCT, 0.5);
        g.mrect(x - 0.35, yd - 0.35, x + 0.35, yd + 0.35, '#DCE9FB', DUCT, 0.25);
      }
      if (!/Toilets/.test(m.name)) g.mrect(m.x1 - 1, north ? m.y1 - 1 : m.y0 + 0.4, m.x1 - 0.4, north ? m.y1 - 0.4 : m.y0 + 1, '#fff', '#7A5B3A', 0.25);
    }
    const b = bath(m); if (b) wet.push([(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]); else if (m.wet || /Laboratory|Clinic|clinic|Treatment|Cafe|Scrub|Sterile|Emergency|Resus|B-20|Pharmacy|Blood|utility|Drug room|Isolation|Anteroom|Ensuite|Cleaner|changing|Prayer|ECG|Sample/.test(m.name)) wet.push(m.iso ? [m.x0 + 2.1, m.y0 + 0.6] : m.y1 - m.y0 < 3 ? [m.x0 + 0.45, m.y0 + 0.5] : [m.x0 + 0.8, m.y0 >= 20 ? m.y0 + 1 : m.y1 <= 6.8 ? m.y1 - 1 : cy]);
    for (const it of furnish(m)) if (it.t === 'bed' || it.t === 'ortable') { const x = it.x + it.w / 2, y = it.w > it.h ? it.y + it.h / 2 : m.y0 > 14 ? it.y + it.h : it.y; g.raw(`<path d="M${g.X(x) - 1} ${g.Y(y) + 0.8} h2 l-1 -1.7 Z" fill="#0B8A3A"/>`); }
    if (m.kind !== 'corridor') label(g, m, m.y1 - m.y0 < 3 ? [] : [`${Math.round(q)} l/s`], 1.9);
  }
  g.mpoly([[29.8, 16], [29.8, 19.7], [21.4, 19.7], [21.4, 7], [62.7, 7], [62.7, 19.7], [29.8, 19.7]], '#0F8FB3', 0.35, '1.5 0.6');
  if (wet.some(p => p[0] < 21)) { if (wet.some(p => p[0] < 21 && p[1] > 14)) g.mpoly([[21.4, 19.7], [1, 19.7]], '#0F8FB3', 0.35, '1.5 0.6'); if (wet.some(p => p[0] < 21 && p[1] < 14)) g.mpoly([[21.4, 7], [1, 7]], '#0F8FB3', 0.35, '1.5 0.6'); }
  for (const [x, y] of wet) { const main = x > 63 ? null : y > 13.5 ? 19.7 : y > 9 ? null : 7; g.mpoly(main ? [[x, main], [x, y]] : x > 63 ? [[62.7, y], [x, y]] : [[21.4, y], [x, y]], '#0F8FB3', 0.35, '1.5 0.6'); g.circ(g.X(x), g.Y(y), 0.9, '#D6F2FA', '#0F8FB3', 0.25); }
  const kw = B.floors[f.n - 1].rooms.reduce((s, m) => s + (m.garden ? 0 : B.area(m) * (m.kind === 'critical' ? 0.22 : /Server|Network/.test(m.name) ? 0.35 : 0.15)), 0);
  g.h('Design air flow', 14, 178); g.table(14, 182, [['Room group', 46], ['Air changes per hour', 34], ['Pressure', 24]], [['Operating rooms', '20, HEPA filter', 'Positive'], ['Emergency, ICU, recovery', '12', f.n === 1 ? 'Negative in triage' : 'Positive in ICU'], ...(f.n === 2 ? [['Isolation room and anteroom', '12, HEPA exhaust', '-10 and -5 Pa']] : []), ['Patient rooms, clinics, public', '6', 'Equal'], ['Toilets, dirty utility, cleaner', '10, exhaust only', 'Negative'], ['Offices, stores, corridors', '4', 'Equal']]);
  g.notes(14, 212, [`This floor: ${(sup / 1000).toFixed(1)} m³/s supply air, about ${kw.toFixed(0)} kW cooling.`, `Main duct at the riser: ${(sup / 1000 / 7).toFixed(2)} m² for 7 m/s, split in two branches.`, 'Air handling units and chillers stand on the roof, sheet A-05.', 'Air flow = area x 3.0 m ceiling x air changes / 3.6.']);
  g.h('Symbols', 140, 178); const key = [`<line x1="-1" y1="1.2" x2="4" y2="1.2" stroke="${DUCT}" stroke-width="2" opacity="0.35"/>|Main supply duct above the corridor`, `<rect x="0" y="0" width="2.6" height="2.6" fill="#DCE9FB" stroke="${DUCT}" stroke-width="0.25"/>|Supply air outlet`, '<rect x="0" y="0" width="2.4" height="2.4" fill="#fff" stroke="#7A5B3A" stroke-width="0.25"/>|Return or exhaust grille', '<line x1="-1" y1="1.2" x2="4" y2="1.2" stroke="#0F8FB3" stroke-width="0.35" stroke-dasharray="1.5 0.6"/>|Hot and cold water, drain beside it', '<circle cx="1.2" cy="1.2" r="0.9" fill="#D6F2FA" stroke="#0F8FB3" stroke-width="0.25"/>|Basin, sink or bathroom', '<path d="M0.2 2.2 h2 l-1 -1.7 Z" fill="#0B8A3A"/>|Medical gas outlets, listed on sheet M-04'];
  key.forEach((s, i) => { const [a, t] = s.split('|'); g.raw(`<g transform="translate(141 ${182 + i * 5.2})">${a}</g>`).text(t, 147, 184.2 + i * 5.2, 2.4); }); g.scalebar(244, 236).north(330, 192);
}

// ---------- Network ----------
const ICON = { router: 'R', switch: 'SW', pc: 'PC', printer: 'PR', server: 'SV', wlc: 'WC', ap: 'AP', tablet: 'TB', laptop: 'LT', gateway: 'GW', door: 'DR', reader: 'RF', smoke: 'SD', siren: 'SN', camera: 'CM' };
const VC = { 10: '#2559C7', 20: '#8A3FC0', 30: '#0F7FA0', 70: '#C9353A', 80: '#007A66', 40: '#A86400', 50: '#3D7A1F', 85: '#007A66', 60: '#5B3FD0', 65: '#B02A72', 90: '#007A66', 75: '#B5480A' };
for (const f of B.floors) {
  const g = sheet(`N-0${f.n}`, `${f.name} network plan`, 250, 'network'); grid(g); plan(g, f, true); for (const m of f.rooms) if (m.kind !== 'corridor' && !/Riser|lifts|Toilets|stairs/.test(m.name)) wrap(m.name, Math.floor((m.x1 - m.x0) * g.k / 1.05)).forEach((l, i, a) => g.text(l, g.X((m.x0 + m.x1) / 2), m.y0 > 14 ? g.Y(m.y1) + 3 + i * 2.2 : g.Y(m.y0) - 1.2 - (a.length - 1 - i) * 2.2, 1.9, { a: 'middle', c: MUTED }));
  g.raw(`<clipPath id="c${f.n}"><rect x="${g.X(0)}" y="${g.Y(B.D)}" width="280" height="108"/></clipPath>`);
  const list = [...B.devices, ...B.smart].filter(v => v.floor === f.n), names = { ...B.vlans, ...B.smartVlans }, sw = list.find(v => v.type === 'switch');
  for (const v of list.filter(k => k.type === 'ap')) g.circ(g.X(v.x), g.Y(v.y), 18 * 4, '#00C9A7', '#007A66', 0.2, `fill-opacity="0.06" stroke-dasharray="1.5 1" clip-path="url(#c${f.n})"`);
  list.filter(v => v.port && v.room !== sw.room).forEach((v, i) => { const cy = (v.y > 13.5 ? 18.2 : 7.2) + (i % 8) * 0.2; g.mpoly([[v.x, v.y], [v.x, cy], [sw.x + (i % 5) * 0.12, cy], [sw.x + (i % 5) * 0.12, sw.y]], VC[v.vlan], 0.28); });
  for (const v of list) { const c = v.vlan ? VC[v.vlan] : NAVY, x = g.X(v.x), y = g.Y(v.y), stack = v.room[0] === 'K' || v.room === 'F1-SVC'; g.rect(x - 2.2, y - 1.5, 4.4, 3, c, '#fff', 0.2, 'rx="0.6"').text(ICON[v.type], x, y + 0.85, 2.1, { a: 'middle', b: 1, c: '#fff' }); if (stack) g.text(v.name, x + 2.7, y + 0.8, 1.9, { b: 1, halo: 1 }); else g.text(v.name, x, y + 3.9, 1.9, { a: 'middle', b: 1, halo: 1 }); }
  const rows = list.filter(v => v.vlan).map(v => [v.name, `${v.vlan} ${names[v.vlan][0]}`, v.port || 'wireless', v.type === 'ap' || !v.fixed ? 'DHCP' : `192.168.${v.vlan}.${v.fixed}`, v.port ? B.cableLength(v) + ' m' : '-']);
  const half = Math.ceil(rows.length / 2), cols = [['Device', 24], ['VLAN', 28], [sw.name + ' port', 19], ['Address', 27], ['Cable', 13]];
  g.h(`Ports on ${sw.name}`, 14, 178).table(14, 182, cols, rows.slice(0, half)).table(130, 182, cols, rows.slice(half));
  g.notes(14, 236, ['Same device names, ports and VLANs as diagrams/network/HMS_Network.pkt.', `Longest cable on this floor: ${Math.max(...list.filter(v => v.port).map(B.cableLength))} m. The limit for a fixed copper cable is 90 m.`, `${sw.name} G0/1 is the trunk to R${f.n}. The floors are joined by fibre on two paths, sheet N-04.`, 'Circle: planned cover of one access point (18 m). Walls make it smaller, so measure it on site.', ...(f.n === 1 ? ['Brown: smart devices, VLAN 75, as in HMS_Network_IoT.pkt. GW controller, DR door, RF card reader, SD smoke detector, SN siren, CM camera. Only the Admin network reaches them.'] : [])]);
  g.scalebar(260, 226).north(330, 192);
}

// ---------- Civil ----------
{
  const g = sheet('C-01', 'Site plan, levels and drainage', 400, 'civil'); g.ox = 16; g.oy = 214; const P = [128, 74], bx = 28, by = 30;
  g.mrect(0, 0, P[0], P[1], '#EEF6E9', NAVY, 0.5, 'stroke-dasharray="5 1.5 1 1.5"');
  g.mrect(-3, -9, P[0] + 3, -1.5, '#D5D8DC', 'none', 0).mpoly([[-3, -5.2], [P[0] + 3, -5.2]], '#fff', 0.6, '4 3').mtext('PUBLIC ROAD', 64, -8.1, 3, { b: 1, c: MUTED });
  const road = '#D5D8DC'; for (const q of [[8, -1.5, 15, 25], [105, -1.5, 112, 68], [8, 18, 112, 25], [8, 61, 112, 68], [8, 25, 15, 68]]) g.mrect(...q, road, 'none', 0);
  g.mrect(bx + 47, 24.9, bx + 58, by, '#F3C6C6', 'none', 0).mtext('Ambulance bay', bx + 52.5, by - 3.4, 2.2, { b: 1, c: RED }); g.mrect(bx - 1, 24.9, bx + 9, by, '#CFF3EB', 'none', 0).mtext('Drop-off', bx + 4, by - 3.4, 2.2, { b: 1, c: DEEP });
  g.mrect(bx, by, bx + B.W, by + B.D, '#fff', NAVY, 0.9); const c = B.courtyard; g.mrect(bx + c.x0, by + c.y0, bx + c.x1, by + c.y1, '#DDEFD6', NAVY, 0.4);
  g.mtext('HOSPITAL', bx + 35, by + 22.5, 4.4, { b: 1 }).mtext(`3 floors, ${(3 * B.STOREY).toFixed(2)} m high. Ground floor level +0.00 = 101.20`, bx + 35, by + 20, 2.4).mtext('Courtyard', bx + 42, by + 13, 2.6, { c: '#2F5D23' });
  let bays = 0, acc = 0; const bay = (x, y, h, t) => { const o = [x, y, x + (h ? 5 : 2.5), y + (h ? 2.5 : 5)]; g.mrect(...o, t ? '#D9E6FD' : '#fff', MUTED, 0.15); if (t) { g.mtext('H', (o[0] + o[2]) / 2, (o[1] + o[3]) / 2 - 0.4, 2.4, { b: 1, c: BLUE }); acc++; } bays++; };
  for (let i = 0; i < 30; i++) bay(19 + i * 2.5, 12.9, false, false); for (let i = 0; i < 30; i++) bay(19 + i * 2.5, 1.5, false, false); g.mrect(15, 6.6, 105, 12.8, road, 'none', 0); g.mtext('Visitor parking', 58, 9.1, 2.8, { b: 1, c: MUTED });
  for (let i = 0; i < 4; i++) bay(bx + 10.5 + i * 3.2, 25.05, false, true);
  for (let i = 0; i < 10; i++) bay(1.5, 31 + i * 2.7, true, false); g.mtext('Staff', 4, 59.3, 2.4, { b: 1, c: MUTED });
  g.mrect(116, 33, 125, 40, '#F1F2F4', NAVY, 0.25).mtext('Transformer', 120.5, 37, 2, {}).mtext('+ 2 generators', 120.5, 35.2, 2, {}); g.mrect(116, 43, 125, 50, '#E1F4FA', NAVY, 0.25).mtext('Water tank', 120.5, 46.9, 2, {}).mtext('90 m³', 120.5, 45, 2, {}); g.mrect(116, 53, 125, 58, '#F1F2F4', NAVY, 0.25).mtext('Oxygen', 120.5, 56, 2, {}).mtext('+ gas plant', 120.5, 54.2, 2, {}); 
  for (const [x, y] of [[20, 71], [32, 71], [44, 71], [56, 71], [68, 71], [80, 71], [92, 71], [104, 71], [21, 34], [21, 42], [21, 50], [21, 57], [116, 8], [121, 14], [116, 20], [121, 26], [4, 22], [4, 14], [4, 6]]) tree(g, x, y, 1.7);
  const pipe = (pts, col, dash) => g.mpoly(pts, col, 0.5, dash); pipe([[120.5, 43], [120.5, 41.5], [101.5, 41.5], [101.5, 38], [98, 38]], '#0F8FB3'); pipe([[120.5, 33], [120.5, 31], [101.5, 31], [101.5, 45.6], [98, 45.6]], '#8A5CD0', '2 0.7'); pipe([[116, 55.5], [103, 55.5], [103, 52], [98, 52]], '#0B8A3A', '1 0.7');
  pipe([[60, 30], [60, 22], [101, 22], [101, -5]], '#7A5B3A', '3 0.8'); pipe([[24, 60], [24, 27.5], [17, 27.5], [17, -5]], '#2559C7', '4 0.8 0.8 0.8'); pipe([[24, 59], [103, 59], [103, 57]], '#2559C7', '4 0.8 0.8 0.8');
  for (const [x, y] of [[60, 22], [101, 22], [101, 0]]) g.circ(g.X(x), g.Y(y), 1, '#fff', '#7A5B3A', 0.35);
  for (const [x, y, v] of [[8, 70, 101.05], [70, 69.5, 101.1], [118, 64, 101.0], [22, 27, 101.05], [100, 28, 101.05], [58, 21, 100.85], [11, 3, 100.6], [109, 3, 100.6]]) g.text('+', g.X(x), g.Y(y) + 0.8, 3, { a: 'middle', c: RED }).text(v.toFixed(2), g.X(x) + 1.4, g.Y(y) + 0.6, 2.1, { c: RED, halo: 1 });
  const beds = B.floors.flatMap(f => f.rooms).reduce((s, m) => s + (m.beds || 0), 0);
  g.h('Site figures', 14, 247); g.table(14, 250, [['Item', 34], ['Value', 26]], [['Plot', `${P[0]} x ${P[1]} m, ${P[0] * P[1]} m²`], ['Building footprint', `${B.W * B.D - B.area(c) | 0} m²`], ['Beds', beds], ['Parking', `${bays} (${acc} accessible)`]], 2.1);
  g.h('Lines', 84, 247); [['#0F8FB3', null, 'Water'], ['#8A5CD0', '2 0.7', 'Electricity'], ['#0B8A3A', '1 0.7', 'Oxygen'], ['#7A5B3A', '3 0.8', 'Sewer, slope 1:80'], ['#2559C7', '4 0.8 0.8 0.8', 'Rain water, slope 1:150']].forEach(([a, b, t], i) => g.line(84, 252 + i * 4.6, 94, 252 + i * 4.6, a, 0.5, b).text(t, 96, 252.8 + i * 4.6, 2.3));
  g.h('Notes', 140, 247).notes(140, 253, ['The ground falls from the building to the public road (101.20 to 100.60).', 'Ambulances use the east gate, visitors the west gate. The two do not cross at the doors.', 'The fire road goes round the whole building and is 7 m wide.', 'Water tank: two days for ' + beds + ' beds at 500 l per bed, clinics and a fire reserve of 40 m³.', 'Levels and the soil are examples. A land survey must replace them.']); g.scalebar(262, 247).north(330, 260);
}

require('./systems')({ Sheet, sheet, sheets, grid, plan, label, wrap, dim, tree, flow, power, DIRTY, C: { NAVY, TEAL, DEEP, MUTED, RED, BLUE, AMBER, LINE, FILL } });
require('./design-sheets')({ sheet, sheets, grid, plan, label, wrap, dim, garden, lattice, hatchMark, C: { NAVY, TEAL, DEEP, MUTED, RED, BLUE, AMBER, LINE, FILL } });

for (const s of sheets) { const p = path.join(OUT, s.dir); fs.mkdirSync(p, { recursive: true }); s.file = path.join(p, `${s.no}_${s.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.svg`); fs.writeFileSync(s.file, s.svg()); }
const order = 'ARCSFMEN'; sheets.sort((a, b) => order.indexOf(a.no[0]) - order.indexOf(b.no[0]) || a.no.localeCompare(b.no));
if (HTML) fs.writeFileSync(HTML, `<!doctype html><meta charset="utf-8"><title>HMS building drawings</title><style>@page{size:420mm 297mm;margin:0}body{margin:0}svg{display:block;width:420mm;height:296.8mm;break-after:page}svg:last-child{break-after:auto}</style>${sheets.map(s => s.svg()).join('')}`);
console.log(sheets.map(s => s.no).join(' '));
