// Air, water and medical gas of one floor: where every duct, pipe and outlet runs. The mechanical sheets (drawings.js) and the 3D model of the systems (build3d.js) both use it.
const B = require('./building'), { furnish, bath } = require('./furniture');
const DIRTY = /Toilets|WC|Ensuite|Cleaner|Dirty/;                                              // air is only taken out
const ACH = m => m.or ? 20 : m.kind === 'critical' || m.iso || m.name === 'Anteroom' ? 12 : DIRTY.test(m.name) ? 10 : { public: 6, clinical: 6, ward: 6, support: 4, staff: 4, core: 2, corridor: 4 }[m.kind];
const flow = m => B.area(m) * 3 * ACH(m) / 3.6;                                          // l/s, 3 m ceiling
const WET = /Laboratory|Clinic|clinic|Treatment|Cafe|Scrub|Sterile|Emergency|Resus|B-20|Pharmacy|Blood|utility|Drug room|WC|Isolation|Anteroom|Ensuite|Cleaner|changing|Prayer|ECG|Sample/;

/** main: from the riser to the corridor and around it. arms: into the west wing. rooms: per room the outlets {pts, x, y}, the exhaust grille, the basin and the gas outlets. */
function floor(f) {
  const west = f.n === 3 ? 15 : 2.5, wet = [];                                              // no ducts over the open roof garden
  const air = { main: [[29.5, 16.5], [29.5, 18.6], [22, 18.6], [22, 8.4], [62, 8.4], [62, 18.6], [29.5, 18.6]], arms: [[[22, 18.6], [west, 18.6]], [[22, 8.4], [west, 8.4]]] };
  const rooms = f.rooms.filter(m => !m.garden && !/Riser|stairs|lifts/.test(m.name)).map(m => {
    const q = flow(m), cy = (m.y0 + m.y1) / 2, north = m.y0 >= 20, south = m.y1 <= 6.8, o = { m, q, outlets: [], gas: [] };
    if (m.kind !== 'corridor') {
      const k = Math.max(1, Math.min(4, Math.round(q / 220))), w = m.x1 - m.x0, main = cy > 13.5 ? 18.6 : 8.4;
      const yd = m.iso ? cy : m.y1 - m.y0 < 4 ? cy - 0.95 : north ? cy + 1.7 : south ? cy - 1.7 : cy + Math.min(2, (m.y1 - m.y0) / 2 - 0.9);
      if (!DIRTY.test(m.name)) for (let i = 0; i < k; i++) {
        const x = m.iso ? m.x1 - 1.2 : m.x0 + w * (i + 0.5) / k;
        if (m.x0 >= 61 || (m.x0 >= 54 && !north && !south)) o.outlets.push({ pts: [[62, Math.min(18.6, Math.max(8.4, yd))], [62, yd], [x, yd]], x, y: yd });
        else if (m.id.includes('LOB') || m.id.includes('LOU')) o.outlets.push({ pts: [[x, 18.6], [x, 16]], x, y: 15.95 }, { pts: [[x, 8.4], [x, 11]], x, y: 11.05 });
        else o.outlets.push({ pts: x < west ? [[west, main], [west, yd], [x, yd]] : [[x, main], [x, yd]], x, y: yd });
      }
      o.grille = /Toilets/.test(m.name) ? [28.9, 13.4] : [m.x1 - 0.7, north ? m.y1 - 0.7 : m.y0 + 0.7];
    }
    const b = bath(m); if (b) o.wet = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]; else if (m.wet || WET.test(m.name)) o.wet = m.iso ? [m.x0 + 2.1, m.y0 + 0.6] : m.y1 - m.y0 < 3 ? [m.x0 + 0.45, m.y0 + 0.5] : [B.sinkX(m), north ? m.y0 + 1 : south ? m.y1 - 1 : cy];
    if (o.wet) wet.push(o.wet);
    for (const it of furnish(m)) if (it.t === 'bed' || it.t === 'ortable') o.gas.push([it.x + it.w / 2, it.w > it.h ? it.y + it.h / 2 : m.y0 > 14 ? it.y + it.h : it.y]);
    return o;
  });
  const water = { main: [[29.8, 16], [29.8, 19.7], [21.4, 19.7], [21.4, 7], [62.7, 7], [62.7, 19.7], [29.8, 19.7]], arms: [] };
  if (wet.some(p => p[0] < 21 && p[1] > 14)) water.arms.push([[21.4, 19.7], [1, 19.7]]);
  if (wet.some(p => p[0] < 21 && p[1] < 14)) water.arms.push([[21.4, 7], [1, 7]]);
  water.pipes = wet.map(([x, y]) => { const main = x > 63 ? null : y > 13.5 ? 19.7 : y > 9 ? null : 7; return main ? [[x, main], [x, y]] : x > 63 ? [...(y > 19.7 ? [[62.7, 19.7]] : []), [62.7, y], [x, y]] : [[21.4, y], [x, y]]; });
  return { air, rooms, water, supply: rooms.reduce((s, o) => s + (DIRTY.test(o.m.name) ? 0 : o.q), 0) };
}
module.exports = { DIRTY, ACH, flow, floor };
