// Solar power and the climate of the site: heat, wind and sound. Numbers for sheets E-05 and A-09.
const B = require('./building'), P = require('./design');
const rad = Math.PI / 180, area = q => (q[2] - q[0]) * (q[3] - q[1]);

// ---------- Solar power ----------
// GHI: sun on a flat square metre in a year, measured in Dhahran (2.03 MWh/m2, study of 1994). PR: part that is left after heat, dust, cables and inverters. The rest are choices of this design.
const PV = { perM2: 0.21, fill: 0.9, GHI: 2030, PR: 0.78, loadFactor: 0.55, price: 0.35, cheap: 0.25, cheapKwh: 6000 };
// Glass with solar cells: cells of 0.22 kW/m2 cover half of the glass and lose a little behind it. It gets hotter than a free panel, so less is left. Both are assumptions.
const PVG = { cover: 0.5, perM2: 0.1, PR: 0.7, SHGC: 0.2, above: 14.6 };
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], MID = [17, 47, 75, 105, 135, 162, 198, 228, 258, 288, 318, 344];
/** Sun above the air on a flat square metre in one day, kWh. */
const above = n => { const l = P.SITE.lat * rad, d = 23.45 * Math.sin(2 * Math.PI * (284 + n) / 365) * rad, w = Math.acos(-Math.tan(l) * Math.tan(d)); return 24 / Math.PI * 1.367 * (1 + 0.033 * Math.cos(2 * Math.PI * n / 365)) * (Math.cos(l) * Math.cos(d) * Math.sin(w) + w * Math.sin(l) * Math.sin(d)); };
/** Sun on a square metre in each month, kWh, hour by hour. The building north of an entrance roof takes the sun from the north and half of the sky; `depth` is the size of that roof. */
function sunOn(kind, depth = 0) {
  const face = { south: 180, west: 270, north: 0, east: 90 }[kind];
  let flat = 0; const m = MID.map((d, i) => { let s = 0; for (let h = 4; h < 20; h += 0.1) { const k = P.sunAt(d, h); if (k.alt <= 0) continue; const a = k.alt * rad, t = 0.1 * DAYS[i] / 1000, beam = 950 * Math.exp(-0.2 / Math.sin(a)), G = beam * Math.sin(a) + 130, north = Math.cos(k.az * rad); flat += G * t;
    if (face !== undefined) s += (beam * Math.cos(a) * Math.max(0, Math.cos((k.az - face) * rad)) + 65 + 0.1 * G) * t;                                    // 0.1: light from the ground
    else { const shadow = Math.max(0, (PVG.above - 3.3) / Math.tan(a) * north); s += (beam * Math.sin(a) * Math.max(0, 1 - shadow / depth) + 65) * t; } } return s; });
  return m.map(v => v * PV.GHI / flat);
}
function solarGlass() {
  const place = (name, m2, sun) => { const kwp = m2 * PVG.perM2, months = sun.map(v => v * kwp * PVG.PR); return { name, m2, kwp, sun: sun.reduce((a, b) => a + b, 0), months, year: months.reduce((a, b) => a + b, 0) }; };
  return [...B.solarGlass.roofs.map(([n, x0, y0, x1, y1]) => place(n + ', roof', (x1 - x0) * (y1 - y0), sunOn('roof', y1 - y0))), place('Two south windows', B.windows(B.floors[0]).filter(w => w.pv).reduce((s, w) => s + w.w * 1.9, 0), sunOn('south'))];
}
/** What the same glass would give in all other windows of the outside walls, kWh a year. */
function otherWindows() { const o = { screened: { m2: 0, year: 0 }, north: { m2: 0, year: 0 } }; for (const g of glass) if (g.side && !g.pv) { const r = o[g.screen ? 'screened' : 'north']; r.m2 += g.m2; r.year += g.m2 * PVG.perM2 * PVG.PR * sunOn(g.side).reduce((a, b) => a + b, 0) * (g.screen ? P.openPart : 1); } return o; }
const solar = (() => {
  const roof = B.solar.reduce((s, q) => s + area(q), 0) * PV.perM2, park = B.canopy.roofs.reduce((s, q) => s + area(q), 0) * PV.fill * PV.perM2, kwp = roof + park;
  const raw = MID.map((n, i) => above(n) * DAYS[i]), clear = PV.GHI / raw.reduce((a, b) => a + b, 0), panels = raw.map(v => v * clear * PV.PR * kwp);
  const glass = solarGlass(), months = panels.map((v, i) => v + glass.reduce((s, g) => s + g.months[i], 0)), year = months.reduce((a, b) => a + b, 0), all = kwp + glass.reduce((s, g) => s + g.kwp, 0);
  return { roof, park, panels: kwp, glass, glassKwp: all - kwp, glassYear: glass.reduce((s, g) => s + g.year, 0), kwp: all, ac: Math.ceil(all * 0.85 / 10) * 10, months, year, tables: B.solar.length };
})();
/** What the solar power does for a building that needs `demand` kW at most. */
function saving(demand) { const need = demand * PV.loadFactor * 8760, left = (need - solar.year) / 12; if (left < PV.cheapKwh) throw new Error('the price of a kWh is no longer the higher one'); return { need, part: solar.year / need, noon: solar.ac / demand, riyal: solar.year * PV.price }; }

// ---------- Heat ----------
// Outside 44 C is the hottest 0.4% of the hours in Dhahran, wind from the north (NOAA engineering weather data, 1973-1996). The humid evening is an assumption for the coast.
const AIR = { hot: 44, inside: 24, wIn: 9.3, humid: 33, wHumid: 24.2 };                    // C, and grams of water in a kg of air
const U = { wall: 0.31, roof: 0.26, glass: 1.8 }, SHGC = 0.25, GLASS = 1.9, FRESH = 2, WHEEL = 0.6;   // W/m2K, walls and roof as on sheet A-06; glass 1.90 m high; fresh air changes; part of the heat that the wheel takes back
const PEOPLE = { public: 0.2, clinical: 0.1, ward: 0.08, critical: 0.12, support: 0.02, staff: 0.1, core: 0.03, corridor: 0.05 }, GEAR = { public: 11, clinical: 35, ward: 20, critical: 55, support: 15, staff: 25, core: 7, corridor: 8 };
const FACE = { south: 180, west: 270, north: 0, east: 90 }, side = w => w.h ? (w.y === 0 ? 'south' : w.y === B.D ? 'north' : null) : w.x === 0 ? 'west' : w.x === B.W ? 'east' : null;
const rooms = B.floors.flatMap(f => f.rooms.filter(m => !m.garden)), floorArea = rooms.reduce((s, m) => s + B.area(m), 0);
const glass = B.floors.flatMap(f => { const sc = P.screens(f); return B.windows(f).map(w => ({ side: side(w), m2: w.w * GLASS, pv: w.pv, screen: sc.some(s => s.x === w.x && s.y === w.y) })); });
/** Sun through one square metre of glass, W, on 21 July. shade: 0.60 m over a south window without a screen. pv: solar cells in the glass, no shade above it. */
function sunIn(s, hour, screen, pv) { if (!s) return 25; const k = P.sunAt(202, hour); if (k.alt <= 0) return 0; const cos = Math.cos(k.alt * rad) * Math.max(0, Math.cos((k.az - FACE[s]) * rad)), beam = 950 * Math.exp(-0.2 / Math.sin(k.alt * rad)) * cos; return (pv ? PVG.SHGC : SHGC) * (beam * P.sunOnGlass(s, 202, hour, { shade: s === 'south' && !screen && !pv ? 0.6 : 0, screen }) + 130 * (screen ? P.openPart : 1)); }
function heatAt(hour) {
  const dT = AIR.hot - AIR.inside - Math.abs(hour - 15) * 0.8, wall = 2 * (B.W + B.D) * 3 * B.STOREY, gm = glass.filter(g => g.side).reduce((s, g) => s + g.m2, 0), kW = v => v / 1000;
  const lps = floorArea * 3 * FRESH / 3.6;
  return { hour, 'Sun through the glass': kW(glass.reduce((s, g) => s + g.m2 * sunIn(g.side, hour, g.screen, g.pv), 0)), 'Walls, roof and glass': kW((wall - gm) * U.wall * (dT + 8) + (B.W * B.D - B.area(B.courtyard)) * U.roof * (dT + 20) + glass.reduce((s, g) => s + g.m2, 0) * U.glass * dT),
    'People': kW(rooms.reduce((s, m) => s + B.area(m) * PEOPLE[m.kind] * 130, 0)), 'Lights and equipment': kW(rooms.reduce((s, m) => s + B.area(m) * (/Server/.test(m.name) ? 250 : /Network/.test(m.name) ? 100 : GEAR[m.kind]) * 0.7, 0)), 'Fresh air': kW(1.2 * lps * dT * (1 - WHEEL)) };
}
const parts = Object.keys(heatAt(12)).slice(1), total = h => parts.reduce((s, k) => s + h[k], 0);
const peak = Array.from({ length: 12 }, (_, i) => heatAt(7 + i)).reduce((a, b) => total(b) > total(a) ? b : a);
const fresh = floorArea * 3 * FRESH / 3.6, humid = 3 * fresh * (AIR.wHumid - AIR.wIn) * (1 - WHEEL) / 1000, water = 1.2 * fresh / 1000 * 3.6 * (AIR.wHumid - AIR.wIn);   // kW, and litres of water in an hour without the wheel
// The windows that this design gave up: five in the south of floor 1, one in the south of floor 2, three in the north.
const closed = (() => { const best = s => Math.max(...Array.from({ length: 12 }, (_, i) => sunIn(s, 7 + i, false))), m2 = 3.6 * GLASS, dT = AIR.hot - AIR.inside; return { n: 9, m2: 9 * m2, kw: (6 * m2 * best('south') + 3 * m2 * best('north') + 9 * m2 * (U.glass - U.wall) * dT) / 1000 }; })();

// ---------- Sound ---------- targets of this design in dB(A), and how much the wall to the next room takes away (Rw, dB)
const SOUND = [['Patient and isolation rooms', '35', '50'], ['Intensive care, recovery', '40', '50'], ['Operating rooms', '45', '50'], ['Clinics and treatment', '40', '50'], ['Offices, meeting, prayer', '40', '45'], ['Corridors and lobby', '45', '-'], ['Plant and electrical rooms', '-', '60']];

function check() {
  const out = []; if (B.windows(B.floors[0]).filter(w => w.pv).length !== B.solarGlass.windows.length) out.push('a window with solar glass is not in the plan');
  for (const [n, x0, , x1] of B.solarGlass.roofs) if (!B.floors[0].rooms.some(m => m.doors.some(k => k[1] === 0 && k[0] - k[2] / 2 > x0 && k[0] + k[2] / 2 < x1))) out.push(`no door under the roof of ${n}`);
  for (const q of B.solar) { for (const u of B.roofUnits) if (q[0] < u[3] && q[2] > u[1] && q[1] < u[4] && q[3] > u[2]) out.push(`a solar table stands on ${u[0]}`); const c = B.courtyard; if (q[0] < c.x1 && q[2] > c.x0 && q[1] < c.y1 && q[3] > c.y0) out.push('a solar table hangs over the courtyard'); if (q[0] < 0.5 || q[1] < 0.5 || q[2] > B.W - 0.5 || q[3] > B.D - 0.5) out.push('a solar table is too close to the edge of the roof'); if (q[1] < 7.9 && q[3] > 7.9) out.push('a solar table stands in the valley'); }
  if (B.floors[0].rooms.filter(m => m.blind).some(m => B.windows(B.floors[0]).some(w => w.h && [m.y0, m.y1].includes(w.y) && w.x > m.x0 && w.x < m.x1))) out.push('a closed room has a window');
  return out;
}
module.exports = { PV, PVG, solar, otherWindows, saving, AIR, U, SHGC, FRESH, WHEEL, heatAt, parts, total, peak, floorArea, fresh, humid, water, closed, SOUND, check };
if (require.main === module) { const p = check(); console.log(p.length ? p.join('\n') : 'climate: the solar tables are clear of the plant and the edges'); console.log(`solar ${solar.roof.toFixed(0)} + ${solar.park.toFixed(0)} + ${solar.glassKwp.toFixed(1)} (glass) kWp, ${(solar.year / 1000).toFixed(0)} MWh a year`); console.log('heat', peak, total(peak).toFixed(0), 'kW,', humid.toFixed(0), 'kW for the damp air', water.toFixed(0), 'l/h; closed windows', closed); process.exitCode = p.length ? 1 : 0; }
