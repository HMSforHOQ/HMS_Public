// Screens on the sunny sides, the courtyard garden and the ways of people and goods. One set of data for the sheets and the 3D model.
const B = require('./building');
const rad = Math.PI / 180;

// ---------- Site: an example place, only used for the sun and for the direction of prayer ----------
const SITE = { name: 'Dammam (example site)', lat: 26.43, lon: 50.10 }, KAABA = { lat: 21.4225, lon: 39.8262 };
/** Direction of prayer in degrees from north, clockwise (great circle). */
const qibla = (() => { const a = SITE.lat * rad, b = KAABA.lat * rad, d = (KAABA.lon - SITE.lon) * rad; return (Math.atan2(Math.sin(d) * Math.cos(b), Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(d)) / rad + 360) % 360; })();
/** Height and direction of the sun, solar time. */
function sunAt(day, hour) {
  const dec = 23.45 * Math.sin(2 * Math.PI * (284 + day) / 365) * rad, h = (hour - 12) * 15 * rad, l = SITE.lat * rad;
  const alt = Math.asin(Math.sin(l) * Math.sin(dec) + Math.cos(l) * Math.cos(dec) * Math.cos(h)), az = Math.atan2(-Math.cos(dec) * Math.sin(h), Math.sin(dec) * Math.cos(l) - Math.cos(dec) * Math.sin(l) * Math.cos(h));
  return { alt: alt / rad, az: (az / rad + 360) % 360 };
}

// ---------- Screens: an eight-pointed star and a cross, cut out of a metal sheet ----------
const TILE = 0.6, STAR = 0.40, CROSS = 0.60, OUT = 0.6;                       // tile in metres, star radius and cross size as a part of it, metres in front of the wall
const inner = Math.cos(45 * rad) / Math.cos(22.5 * rad);
const starAt = (cx, cy, r) => Array.from({ length: 16 }, (_, i) => { const q = i % 2 ? r * inner : r, a = i * 22.5 * rad; return [cx + q * Math.cos(a), cy + q * Math.sin(a)]; });
const star = starAt(0.5, 0.5, STAR);                                          // openings in one tile, 0 to 1
// The cross is what four touching stars leave free round the corner of the tile, made smaller.
const cross = [[1, 1, 180], [-1, 1, 270], [-1, -1, 0], [1, -1, 90]].flatMap(([sx, sy, a0]) => { const p = [0, 1, 2, 3].map(i => { const q = i % 2 ? 0.5 * inner : 0.5, a = (a0 + (4 - i) * 22.5) * rad; return [sx * 0.5 + q * Math.cos(a), sy * 0.5 + q * Math.sin(a)]; }); return p; }).sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0])).map(p => p.map(v => v * CROSS));
const polyArea = p => Math.abs(p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0) / 2);
const openPart = polyArea(star) + polyArea(cross);
/** Screens of a floor: {side, x, y, w, z0, z1, hatch}. South, west and east on floors 2 and 3, and the west side of the lobby. */
function screens(f) {
  const res = [];
  for (const w of B.windows(f)) {
    const side = w.h ? (w.y === 0 ? 'south' : null) : w.x === 0 ? 'west' : w.x === B.W ? 'east' : null;
    if (!side || (f.n === 1 && side !== 'west')) continue;
    const n = Math.max(3, Math.round((w.w + 0.6) / TILE)); res.push({ side, x: w.x, y: w.y, w: n * TILE, z0: 0.3, z1: 3.3, hatch: false });
  }
  for (const side of ['south', 'west', 'east']) { const l = res.filter(s => s.side === side && s.w > 2); for (const s of side === 'south' ? [l[0], l[l.length - 1]] : [l[0]]) if (s) s.hatch = true; }   // these open for the fire service
  return res;
}
/** Part of the glass that gets direct sun. shade = depth of a horizontal sun shade, screen = with a screen. */
function sunOnGlass(side, day, hour, { shade = 0, screen = false } = {}) {
  const s = sunAt(day, hour), face = { south: 180, west: 270, east: 90 }[side], g = Math.cos((s.az - face) * rad); if (s.alt <= 0 || g <= 0.01) return 0;
  const drop = shade ? Math.max(0, shade * Math.tan(s.alt * rad) / g - 0.05) : 0;
  return Math.max(0, 1 - drop / 1.9) * (screen ? openPart : 1);
}

// ---------- The logo on the south wall: a round light box on the closed part of floor 2 ----------
const SIGN = { floor: 2, x: 38, z: 2.25, r: 1.95 };                            // middle and radius in metres, z above that floor

// ---------- Courtyard garden ----------
const C = B.courtyard;
const garden = {
  loop: { x0: 31, y0: 10.5, x1: 53, y1: 16.5, w: 1.5 },
  green: [[33.6, 9.45, 53.6, 10.3], [30.4, 16.7, 42.6, 17.55], [45.4, 16.7, 53.6, 17.55], [32.5, 12, 39.2, 15], [44.8, 12, 51.5, 15]],
  square: { x: 42, y: 13.5, r: 1.3 },
  trees: [[35.4, 13.5, 1.35], [37.8, 13.5, 1.1], [46.2, 13.5, 1.1], [48.6, 13.5, 1.35]],
  raised: [[32.6, 12.2, 33.4, 14.8], [50.6, 12.2, 51.4, 14.8]],
  benches: [[39.6, 12.6, 40.1, 14.4], [43.9, 12.6, 44.4, 14.4], [35.3, 14.45, 36.9, 14.95], [47.2, 12.05, 48.8, 12.55]],
  rail: [44.8, 15.05, 51.5, 15.05], surfaces: [[44.8, 15.1, 47, 16.5, 'Slabs'], [47, 15.1, 49.2, 16.5, 'Gravel, bound'], [49.2, 15.1, 51.4, 16.5, 'Wood']],
  lights: [[32, 9.9], [44, 17.1], [39.5, 12.2], [44.5, 12.2], [39.5, 14.8], [44.5, 14.8]],
  doors: B.floors[0].rooms.flatMap(m => m.doors.filter(k => k[0] > C.x0 && k[0] < C.x1 && (k[1] === C.y0 || k[1] === C.y1))),
};

// ---------- Ways of people and goods ----------
const KINDS = { visitor: ['Visitors', '#2559C7', -0.8], patient: ['Patients in bed', '#C9353A', -0.4], staff: ['Staff', '#0B8A3A', 0], clean: ['Clean goods', '#7B3FC4', 0.4], dirty: ['Used goods and waste', '#8A5A2B', 0.8] };
const LIFT = { visitor: [25.1, 17.7], bed: [27.7, 17.7] };
/** From door to door along the corridors, in the lane of its group. turn: 1 = against the clock (south, east, north, west), -1 = with the clock, 0 = the shorter one. */
function along(from, to, lane, turn = 0) {
  const r = [22.42 + lane, 7.88 + lane, 61.58 - lane, 19.12 - lane], w = r[2] - r[0], h = r[3] - r[1], P = 2 * (w + h);
  const place = ([x, y]) => { const d = [[Math.min(Math.abs(y - B.GY[1]), Math.abs(y - B.GY[2])), 0], [Math.min(Math.abs(x - 63), Math.abs(x - 60.15)), 1], [Math.min(Math.abs(y - B.GY[3]), Math.abs(y - B.GY[4])), 2], [Math.min(Math.abs(x - 21), Math.abs(x - 23.85)), 3]].filter(([, s]) => s % 2 ? y > 6.5 && y < 20.5 : x > 21 && x < 63).sort((a, b) => a[0] - b[0])[0][1]; return d === 0 ? x - r[0] : d === 1 ? w + y - r[1] : d === 2 ? w + h + r[2] - x : 2 * w + h + r[3] - y; };
  const point = t => { t = (t % P + P) % P; return t < w ? [r[0] + t, r[1]] : t < w + h ? [r[2], r[1] + t - w] : t < 2 * w + h ? [r[2] - (t - w - h), r[3]] : [r[0], r[3] - (t - 2 * w - h)]; };
  const a = place(from), fwd = ((place(to) - a) % P + P) % P, up = turn ? turn > 0 : fwd <= P / 2, len = up ? fwd : P - fwd, corners = [];
  for (let k = -4; k <= 8; k++) { const q = Math.floor(k / 4) * P + [0, w, w + h, 2 * w + h][(k + 8) % 4], d = up ? q - a : a - q; if (d > 0.01 && d < len - 0.01) corners.push([d, point(q)]); }
  // a door beside the lane is reached square to the wall
  const square = (p, q) => Math.abs(p[0] - q[0]) > 0.01 && Math.abs(p[1] - q[1]) > 0.01 ? [[p[0], q[1]]] : [], s = point(a), e = point(up ? a + len : a - len);
  return [from, ...square(s, from), s, ...corners.sort((p, q) => p[0] - q[0]).map(q => q[1]), e, ...square(e, to), to];
}
const ways = [], go = (floor, kind, name, from, to, { turn = 0, pre = [], post = [] } = {}) => ways.push({ floor, kind, name, pts: [...pre, ...(from ? along(from, to, KINDS[kind][2], turn) : []), ...post] });
go(1, 'visitor', 'Main entrance to the visitor lift', [21, 11.7], LIFT.visitor, { pre: [[3.5, 0], [3.5, 11.7]] });
go(1, 'visitor', 'Main entrance to clinics and pharmacy', null, null, { pre: [[2.7, 0], [2.7, 19.3], [20.15, 19.3], [20.15, 20.55]] });
go(1, 'patient', 'Ambulance to resuscitation', null, null, { pre: [[52.5, 0], [52.5, 3.4], [57.5, 3.4]] });
go(1, 'patient', 'Emergency to the bed lift', [52.5, 6.45], LIFT.bed, { turn: 1, pre: [[52.5, 3.4]] });
go(1, 'staff', 'Service entrance to the staff room', [63, 10.5], [63, 12.5], { pre: [[70, 10.5]], post: [[64.5, 12.5]] });
go(1, 'staff', 'Staff room to the nurse station', [63, 12.5], [31.5, 20.55]);
go(1, 'clean', 'Deliveries to the clean store', [63, 10.9], [63, 19], { pre: [[70, 10.9]], post: [[65, 19]] });
go(1, 'dirty', 'Bed lift to the waste room', LIFT.bed, [63, 10.1], { turn: -1, post: [[71.6, 10.1], [71.6, 3], [68.5, 3]] });
go(2, 'visitor', 'Visitor lift to the lounge', LIFT.visitor, [21, 11.7], { post: [[13, 11.7]] });
go(2, 'visitor', 'Visitor lift to the wards', LIFT.visitor, [63, 13.7], { turn: -1 });
go(2, 'patient', 'Bed lift to intensive care and wards', LIFT.bed, [57, 20.55], { turn: -1 });
go(2, 'patient', 'Bed lift to the isolation room', LIFT.bed, [24.7, 20.55], { post: [[24.7, 25]] });
go(2, 'staff', 'Staff stairs to the ward nurse station', [63, 7.8], [58.65, 6.45], { pre: [[64.4, 7.8]] });
go(2, 'staff', 'Staff stairs to the ICU nurse station', [63, 7.8], [31.5, 20.55], { turn: 1, pre: [[64.4, 7.8]] });
go(2, 'clean', 'Bed lift to the clean utility and linen', LIFT.bed, [55, 9.3], { turn: 1 });
go(2, 'dirty', 'Dirty utility to the bed lift', [43.25, 6.45], LIFT.bed, { turn: -1 });
go(3, 'visitor', 'Visitor lift to the administration', LIFT.visitor, [21, 11.7], { post: [[17.5, 11.7]] });
go(3, 'visitor', 'Visitor lift to C-303 and C-304', LIFT.visitor, [61, 20.55], { turn: 1 });
go(3, 'patient', 'Bed lift to the operating rooms', LIFT.bed, [51, 20.55], { turn: -1 });
go(3, 'staff', 'Changing room to the scrub room', [27.2, 20.55], [42.85, 20.55], { turn: -1 });
go(3, 'clean', 'Sterile services to the sterile store', [39, 6.45], [42.85, 20.55], { turn: 1 });
go(3, 'dirty', 'Operating rooms to sterile services', [51, 20.55], [31, 6.45], { turn: 1 });
for (const w of ways) w.metres = B.length(w.pts);
/** Points every 0.25 m of a way. */
const steps = pts => pts.slice(1).flatMap((p, i) => { const a = pts[i], n = Math.max(1, Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1]) / 0.25)); return Array.from({ length: n + 1 }, (_, k) => [a[0] + (p[0] - a[0]) * k / n, a[1] + (p[1] - a[1]) * k / n]); });
const roomAt = (f, [x, y]) => f.rooms.find(m => x > m.x0 + 0.05 && x < m.x1 - 0.05 && y > m.y0 + 0.05 && y < m.y1 - 0.05);

function check() {
  const out = [];
  if (B.windows(B.floors[SIGN.floor - 1]).some(w => w.h && w.y === 0 && Math.abs(w.x - SIGN.x) < w.w / 2 + SIGN.r + 0.3)) out.push('the logo hangs over a window');
  if (openPart < 0.4 || openPart > 0.6) out.push(`the screen is ${(openPart * 100).toFixed(0)}% open`);
  // garden: the path is free and wide enough for a wheelchair to turn round
  const g = garden, l = g.loop, hit = (a, b) => a[0] < b[2] - 0.01 && b[0] < a[2] - 0.01 && a[1] < b[3] - 0.01 && b[1] < a[3] - 0.01;
  const path = [[l.x0, l.y0, l.x1, l.y0 + l.w], [l.x0, l.y1 - l.w, l.x1, l.y1], [l.x0, l.y0, l.x0 + l.w, l.y1], [l.x1 - l.w, l.y0, l.x1, l.y1]];
  for (const [n, list] of [['planting', g.green], ['a raised bed', g.raised], ['a bench', g.benches]]) for (const q of list) { if (path.some(p => hit(p, q))) out.push(`${n} stands on the garden path at ${q[0]},${q[1]}`); if (q[0] < C.x0 || q[2] > C.x1 || q[1] < C.y0 || q[3] > C.y1) out.push(`${n} is outside the courtyard`); }
  if (l.w < 1.5) out.push('the garden path is under 1.50 m'); if (g.doors.length < 2) out.push('the courtyard needs two ways out');
  for (const [x, y] of g.doors) if (g.green.some(q => hit(q, [x - 0.9, y - 1.2, x + 0.9, y + 1.2]))) out.push(`planting in front of the garden door at ${x}`);
  // ways: through doors and openings only, and each group stays out of the rooms of the others
  for (const w of ways) {
    const f = B.floors[w.floor - 1], walls = B.walls(f), bad = new Set();
    const pts = steps(w.pts).filter(([x]) => x < B.W + 0.01);
    for (const [x, y] of pts) { for (const k of walls) if (!k.ext && (k.x0 === k.x1 ? Math.abs(x - k.x0) < 0.12 && y > k.y0 + 0.01 && y < k.y1 - 0.01 : Math.abs(y - k.y0) < 0.12 && x > k.x0 + 0.01 && x < k.x1 - 0.01)) bad.add(`goes through a wall at ${x.toFixed(1)},${y.toFixed(1)}`); const m = roomAt(f, [x, y]); if (m && w.kind !== 'visitor' && m.kind === 'public') bad.add(`goes through ${m.name}`); if (w.kind === 'visitor' && m && m.kind === 'corridor' && w.floor === 3 && y > 17.7 && x > 29 && x < 56) bad.add('goes past the operating rooms'); if (w.name === 'Emergency to the bed lift' && x < 23.85) bad.add('goes past the lobby'); }
    if (bad.size) out.push(`floor ${w.floor}, ${w.name}: ${[...bad][0]}`);
  }
  return out;
}
module.exports = { SITE, qibla, sunAt, TILE, STAR, CROSS, OUT, star, cross, openPart, screens, sunOnGlass, SIGN, garden, KINDS, LIFT, ways, check };
if (require.main === module) {
  const p = check(); console.log(p.length ? p.join('\n') : 'design: screens, garden and ways are consistent'); process.exitCode = p.length ? 1 : 0;
  console.log(`screens: ${(openPart * 100).toFixed(0)}% open, ${B.floors.map(f => screens(f).length).join(' + ')} pieces; direction of prayer ${qibla.toFixed(0)} degrees`);
  for (const w of ways) console.log(`floor ${w.floor}  ${w.kind.padEnd(8)}${w.metres.toFixed(0).padStart(4)} m  ${w.name}`);
}
