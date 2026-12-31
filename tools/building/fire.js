// Fire safety of a floor: the two smoke compartments and the real walking distance to a way out, measured around the walls.
const B = require('./building');
// The smoke barrier stands on a wall line in the north wing and in the south wing. The open courtyard separates the part between them.
const barrier = { 1: { n: 35, s: 35 }, 2: { n: 35, s: 35 }, 3: { n: 35, s: 42 } };
const LIMIT = { exit: 61, cabinet: 23, area: 2090 };                         // metres, metres, square metres
const cabinets = f => [[f.n === 1 ? 25.8 : 28.45, 20.35], [51.2, 20.35], [31, 6.65], [47, 6.65], [62.8, 15.2], [20.8, 14.5], ...(f.n === 3 ? [[14.3, 9], [16.2, 20.2], [13.6, 6.1]] : [[0.4, 16.8]])].concat(f.n === 1 ? [[69.6, 1.6], [69.6, 14.2]] : []);
const exits = f => f.rooms.flatMap(m => m.stairs ? [[m.doors[0][0] + 0.4, m.doors[0][1]]] : []).concat(f.n === 1 ? [[3.5, 0.4], [52.5, 0.4], [69.6, 7.8], [69.6, 10.5]] : []);
const own = f => f.n === 1 ? [[69.6, 3], [69.6, 15.6]] : [];                 // rooms with a door straight to the yard

const Q = 0.25, NX = B.W / Q, NY = B.D / Q, at = (x, y) => Math.floor(y / Q) * NX + Math.floor(x / Q), mid = i => [(i % NX + 0.5) * Q, (Math.floor(i / NX) + 0.5) * Q];
/** Distance from every point of the floor to the nearest target. */
function field(f, targets) {
  const right = new Uint8Array(NX * NY), up = new Uint8Array(NX * NY), c = B.courtyard;
  for (const w of B.walls(f)) if (w.x0 === w.x1) { const i = Math.floor((w.x0 - Q / 2) / Q); if (i >= 0 && i < NX) for (let j = 0; j < NY; j++) { const y = (j + 0.5) * Q; if (y > w.y0 && y < w.y1) right[j * NX + i] = 1; } }
    else { const j = Math.floor((w.y0 - Q / 2) / Q); if (j >= 0 && j < NY) for (let i = 0; i < NX; i++) { const x = (i + 0.5) * Q; if (x > w.x0 && x < w.x1) up[j * NX + i] = 1; } }
  const open = i => { const [x, y] = mid(i); return !(x > c.x0 && x < c.x1 && y > c.y0 && y < c.y1); };
  const dist = new Float32Array(NX * NY).fill(Infinity), prev = new Int32Array(NX * NY).fill(-1); let list = targets.map(t => at(...t)); list.forEach(i => { dist[i] = 0; });
  const step = (i, dx, dy) => { const x = i % NX + dx, y = Math.floor(i / NX) + dy; if (x < 0 || y < 0 || x >= NX || y >= NY) return -1; const k = y * NX + x; return (dx ? right[dx > 0 ? i : k] : up[dy > 0 ? i : k]) || !open(k) ? -1 : k; };
  while (list.length) {
    const next = new Set();
    for (const i of list) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      let k; if (dx && dy) { const a = step(i, dx, 0), b = step(i, 0, dy); if (a < 0 || b < 0) continue; k = step(a, 0, dy); if (k < 0 || step(b, dx, 0) < 0) continue; } else k = step(i, dx, dy);
      if (k >= 0 && dist[k] > dist[i] + Q * Math.hypot(dx, dy) + 1e-4) { dist[k] = dist[i] + Q * Math.hypot(dx, dy); prev[k] = i; next.add(k); }
    }
    list = [...next];
  }
  return { dist, prev };
}
/** The farthest point of the floor and the way from it. Shafts and lifts are left out. */
function farthest(f, targets) {
  const { dist, prev } = field(f, targets); let best = -1;
  for (const m of f.rooms) { if (m.lifts || m.name === 'Riser') continue; for (let x = m.x0 + 0.4; x < m.x1 - 0.2; x += 0.5) for (let y = m.y0 + 0.4; y < m.y1 - 0.2; y += 0.5) { const i = at(x, y); if (!isFinite(dist[i])) throw new Error(`floor ${f.n}: no way out of ${m.id}`); if (best < 0 || dist[i] > dist[best]) best = i; } }
  const way = []; for (let i = best; i >= 0; i = prev[i]) way.push(mid(i));
  return { metres: dist[best], way };
}
/** West and east compartment in square metres. */
function compartments(f) {
  const b = barrier[f.n], o = [0, 0];
  for (const m of f.rooms) { if (m.garden) continue; const x = (m.y0 + m.y1) / 2 > 13.5 ? b.n : b.s, h = m.y1 - m.y0; if (m.y0 > 9 && m.y1 < 18) { o[m.x0 < 35 ? 0 : 1] += B.area(m); continue; } o[0] += Math.max(0, Math.min(m.x1, x) - m.x0) * h; o[1] += Math.max(0, m.x1 - Math.max(m.x0, x)) * h; }
  return o;
}
/** The compartments as rectangles: [x0, y0, x1, y1, 0 = west or 1 = east]. */
function zones(f) {
  const b = barrier[f.n], o = [], add = (x0, y0, x1, y1, w) => { if (x1 > x0) o.push([x0, y0, x1, y1, w]); };
  for (const m of f.rooms) { if (m.garden) continue; if (m.y0 > 9 && m.y1 < 18) { add(m.x0, m.y0, m.x1, m.y1, m.x0 < 35 ? 0 : 1); continue; } const x = m.y0 + m.y1 > 27 ? b.n : b.s; add(m.x0, m.y0, Math.min(m.x1, x), m.y1, 0); add(Math.max(m.x0, x), m.y0, m.x1, m.y1, 1); }
  return o;
}
function check() {
  const out = [];
  for (const f of B.floors) {
    const b = barrier[f.n];
    for (const m of f.rooms) if (m.kind !== 'corridor' && !(m.y0 > 9 && m.y1 < 18)) { const x = m.y0 > 14 ? b.n : b.s; if (m.x0 < x && m.x1 > x) out.push(`floor ${f.n}: the smoke barrier cuts ${m.id}`); }
    compartments(f).forEach(a => { if (a > LIMIT.area) out.push(`floor ${f.n}: a smoke compartment has ${a.toFixed(0)} m2`); });
    for (const [n, t] of [['exit', exits(f).concat(own(f))], ['cabinet', cabinets(f)]]) { const d = farthest(f, t).metres; if (d > LIMIT[n]) out.push(`floor ${f.n}: ${d.toFixed(1)} m to the nearest ${n}, ${LIMIT[n]} m is the limit`); }
  }
  return out;
}
module.exports = { barrier, cabinets, exits, own, farthest, compartments, zones, check, LIMIT };
if (require.main === module) { const p = check(); console.log(p.length ? p.join('\n') : 'fire safety: every floor is inside the limits'); for (const f of B.floors) console.log(`floor ${f.n}: exit ${farthest(f, exits(f).concat(own(f))).metres.toFixed(1)} m, cabinet ${farthest(f, cabinets(f)).metres.toFixed(1)} m, compartments ${compartments(f).map(a => a.toFixed(0)).join(' and ')} m2`); process.exitCode = p.length ? 1 : 0; }
