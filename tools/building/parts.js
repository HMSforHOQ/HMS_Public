// Structure, lighting and power, sprinklers and fire walls, and the site: where every part stands. The sheets (drawings.js, systems.js) and the 3D model of the systems (build-systems.js) both use it.
const B = require('./building'), { GX, GY } = B;

// ---------- Structure ----------
const LOAD = 12, SOIL = 200;                                                     // kN/m2 service load per level, kPa allowed on the soil
const span = (a, i) => [(i ? a[i] - a[i - 1] : 0) / 2, (i < a.length - 1 ? a[i + 1] - a[i] : 0) / 2];
const columns = B.columns.map(c => {
  const [l, r] = span(GX, c.i), [dn, up] = span(GY, c.j), side = c.x > 30 && c.x < 54, low = side && c.j === 3 ? 0 : dn, high = side && c.j === 2 ? 0 : up;       // no slab over the courtyard
  const a = (l + r) * (low + high), kn = a * LOAD * 3, need = kn / SOIL; return { ...c, a, kn, need, side: Math.max(1.2, Math.ceil(Math.sqrt(need) * 10) / 10) };
});
// Footings. Two rows are only 2.85 m apart, so they share one combined footing.
const pads = [], at = (i, j) => columns.find(c => c.i === i && c.j === j);
GX.forEach((x, i) => {
  for (const j of [0, 5]) { const c = at(i, j); pads.push({ x, y: c.y, w: c.side, h: c.side, kn: c.kn, t: 0.5, n: 1 }); }
  if (i === 4) { for (const j of [1, 4]) { const c = at(i, j); pads.push({ x, y: c.y, w: c.side, h: c.side, kn: c.kn, t: 0.5, n: 1 }); } pads.push({ x: 26.8, y: 13.5, w: 7.4, h: 9.4, kn: 2 * 7 * 5.5 * LOAD * 3, t: 0.7, n: 3 }); return; }
  for (const [a, b] of [[1, 2], [3, 4]]) { const p = at(i, a), q = at(i, b), need = p.need + q.need, h = 4.2, w = Math.max(1.4, Math.ceil(need / h * 10) / 10); pads.push({ x, y: (p.y + q.y) / 2, w, h, kn: p.kn + q.kn, t: 0.6, n: 2 }); }
});
const types = {}; for (const p of pads) { const k = `${p.w.toFixed(1)}x${p.h.toFixed(1)}`; (types[k] = types[k] || []).push(p); }
const padTypes = Object.entries(types).sort((a, b) => a[1][0].n - b[1][0].n || a[1][0].w - b[1][0].w); padTypes.forEach(([, ps], i) => { for (const p of ps) p.tag = 'F' + (i + 1); });
/** Beams of a floor: [from, to, mark]. */
const beams = [];
GX.forEach(x => GY.slice(1).forEach((y, j) => { if (j === 2 && x > 25 && x < 54) return; beams.push([[x, GY[j]], [x, y], j === 2 ? 'B1' : 'B2']); }));
GY.forEach((y, j) => j === 1 ? beams.push([[0, y], [63, y], 'B1']) : j === 2 || j === 3 ? [[0, 23.85], [30, B.W]].forEach(([a, b]) => beams.push([[a, y], [b, y], 'B1'])) : beams.push([[0, y], [B.W, y], 'B1']));
const cores = [[23.85, 9.3, 30, 17.7], [63, 6, 70, 9.6]];                       // walls W1 round the lifts and stairs

// ---------- Lighting and power ----------
const LUX = { public: 200, clinical: 500, ward: 300, critical: 1000, support: 200, staff: 500, core: 150, corridor: 200 };
const priority = m => /Server|Network/.test(m.name) || m.kind === 'critical' ? 'UPS' : m.kind === 'ward' || m.kind === 'corridor' || m.kind === 'core' || /Laboratory|Blood|Pharmacy|station/.test(m.name) ? 'GEN' : 'NORMAL';
const tray = [[29.5, 16], [29.5, 19], [61.7, 19], [61.7, 8], [22.3, 8], [22.3, 19], [29.5, 19]], trayEast = [[61.7, 19], [63, 19]], board = f => f.n === 1 ? [66, 16.6] : [29.5, 15.4];
/** Lamps and double sockets of every room, with its circuit number. */
function electric(f) {
  let ci = 0;
  return f.rooms.filter(m => !m.garden).map(m => {
    const w = m.x1 - m.x0, h = m.y1 - m.y0, cor = m.kind === 'corridor', o = { m, lamps: [], sockets: [], circuit: 0 }, nx = Math.max(1, Math.round(w / (cor ? 3.5 : 2.8))), ny = Math.max(1, Math.round(h / (cor ? 3.5 : 2.8)));
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) o.lamps.push([m.x0 + w * (i + 0.5) / nx, m.y0 + h * (j + 0.5) / ny]);
    if (cor || /Riser|stairs/.test(m.name)) return o;
    const top = m.y0 > 14; for (let x = m.x0 + 0.9; x < m.x1 - 0.4; x += m.kind === 'critical' ? 1.4 : 2.6) o.sockets.push([x, top ? m.y1 - 0.35 : m.y0 + 0.35]);
    if (h > 5) o.sockets.push([m.x0 + 0.35, (m.y0 + m.y1) / 2 + 0.4], [m.x1 - 0.35, (m.y0 + m.y1) / 2 + 0.4]);
    o.circuit = ++ci; return o;
  });
}

// ---------- Fire ----------
const cleanGas = m => /Server|Network|Electrical/.test(m.name), risk = m => /Server|Network|Electrical|Waste|store|Linen|Laboratory|Pharmacy|Sterile|Drug/.test(m.name), shaft = m => !!(m.stairs || m.lifts || m.name === 'Riser');
/** Sprinkler heads and smoke detectors of every room. The sheets move a mark aside where a name stands. */
const sprinklers = f => f.rooms.filter(m => !m.garden).map(m => {
  const w = m.x1 - m.x0, h = m.y1 - m.y0, cells = (nx, ny) => { const o = []; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) o.push([m.x0 + w * (i + 0.5) / nx, m.y0 + h * (j + 0.5) / ny, nx === 1 && j === (ny - 1) / 2]); return o; };
  return { m, gas: cleanGas(m), heads: cleanGas(m) || m.lifts ? [] : cells(Math.ceil(w / 4), Math.ceil(h / 4)), smoke: cells(Math.ceil(w / 9), Math.ceil(h / 9)) };
});
/** The walls of a room as lines. */
function edges(f, m) {
  const o = []; for (const q of B.walls(f)) { const h = q.y0 === q.y1; if (h && (q.y0 === m.y0 || q.y0 === m.y1)) { const p = Math.max(q.x0, m.x0), r = Math.min(q.x1, m.x1); if (r > p) o.push([[p, q.y0], [r, q.y0]]); } if (!h && (q.x0 === m.x0 || q.x0 === m.x1)) { const p = Math.max(q.y0, m.y0), r = Math.min(q.y1, m.y1); if (r > p) o.push([[q.x0, p], [q.x0, r]]); } }
  return o;
}
const exitSigns = f => f.rooms.filter(m => m.stairs).map(m => [m.x0 - 0.9, m.doors[0][1] + 1.35]).concat(f.n === 1 ? [[3.5, 1], [52.5, 1], [68.6, 10.9], [68.8, 9.05]] : []);

// ---------- Site: metres from the south-west corner of the plot ----------
const site = {
  plot: [128, 74], bx: 28, by: 30, road: [-3, -9, 131, -1.5], roads: [[8, -1.5, 15, 25], [105, -1.5, 112, 68], [8, 18, 112, 25], [8, 61, 112, 68], [8, 25, 15, 68]], parking: [15, 6.6, 105, 12.8],
  ambulance: [75, 24.9, 86, 30], dropOff: [27, 24.9, 37, 30],
  bays: [...Array.from({ length: 30 }, (_, i) => [19 + i * 2.5, 12.9, false, false]), ...Array.from({ length: 30 }, (_, i) => [19 + i * 2.5, 1.5, false, false]), ...Array.from({ length: 4 }, (_, i) => [38.5 + i * 3.2, 25.05, false, true]), ...Array.from({ length: 10 }, (_, i) => [1.5, 31 + i * 2.7, true, false])],   // x, y, across, accessible
  plant: [['Transformer', '+ 2 generators', 116, 33, 125, 40], ['Water tank', '90 m³', 116, 43, 125, 50], ['Oxygen', '+ gas plant', 116, 53, 125, 58]],
  trees: [[20, 71], [32, 71], [44, 71], [56, 71], [68, 71], [80, 71], [92, 71], [104, 71], [21, 34], [21, 42], [21, 50], [21, 57], [116, 8], [121, 14], [116, 20], [121, 26], [4, 22], [4, 14], [4, 6]],
  pipes: [
    { kind: 'water', color: '#0F8FB3', pts: [[120.5, 43], [120.5, 41.5], [101.5, 41.5], [101.5, 38], [98, 38]] }, { kind: 'power', color: '#8A5CD0', dash: '2 0.7', pts: [[120.5, 33], [120.5, 31], [101.5, 31], [101.5, 45.6], [98, 45.6]] },
    { kind: 'oxygen', color: '#0B8A3A', dash: '1 0.7', pts: [[116, 55.5], [103, 55.5], [103, 52], [98, 52]] }, { kind: 'sewer', color: '#7A5B3A', dash: '3 0.8', pts: [[60, 30], [60, 22], [101, 22], [101, -5]] },
    { kind: 'rain', color: '#2559C7', dash: '4 0.8 0.8 0.8', pts: [[24, 60], [24, 27.5], [17, 27.5], [17, -5]] }, { kind: 'rain', color: '#2559C7', dash: '4 0.8 0.8 0.8', pts: [[24, 59], [103, 59], [103, 57]] }],
  manholes: [[60, 22], [101, 22], [101, 0]],
};
const bayBox = ([x, y, across]) => [x, y, x + (across ? 5 : 2.5), y + (across ? 2.5 : 5)];
module.exports = { LOAD, SOIL, columns, pads, padTypes, beams, cores, LUX, priority, tray, trayEast, board, electric, risk, shaft, sprinklers, edges, exitSigns, site, bayBox };
