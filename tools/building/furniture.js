// Furniture and fixed equipment of a room, as boxes in metres: {t, x, y, w, h, z}. Used by the plans and the 3D model.
function bath(m) {                                   // small bathroom in the corner away from the door
  if (!m.bath) return null;
  const [dx, dy] = m.doors[0], s = 2.2;
  if (dy === m.y0) return dx - m.x0 < m.x1 - dx ? { x0: m.x1 - s, y0: m.y0, x1: m.x1, y1: m.y0 + s, door: [m.x1 - s, m.y0 + 1.4, 0.8] } : { x0: m.x0, y0: m.y0, x1: m.x0 + s, y1: m.y0 + s, door: [m.x0 + s, m.y0 + 1.4, 0.8] };
  return { x0: m.x0, y0: m.y1 - s, x1: m.x0 + s, y1: m.y1, door: [m.x0 + 1.4, m.y1 - s, 0.8] };
}
function furnish(m) {
  const o = [], add = (t, x, y, w, h, z = 0.75) => o.push({ t, x, y, w, h, z });
  const w = m.x1 - m.x0, h = m.y1 - m.y0, cx = (m.x0 + m.x1) / 2, cy = (m.y0 + m.y1) / 2, north = m.y0 > 14;
  const b = bath(m);
  if (b) { add('wc', b.x0 + 0.25, b.y0 + 0.25, 0.4, 0.6, 0.45); add('basin', b.x1 - 0.7, b.y0 + 0.2, 0.5, 0.4, 0.85); }
  if (m.or) { add('ortable', cx - 0.3, cy - 0.9, 0.6, 2, 0.95); add('cart', cx - 1.5, cy + 0.6, 0.6, 0.6, 1.3); add('cart', m.x0 + 0.4, m.y1 - 1, 1.8, 0.5, 1); }
  else if (m.beds) {
    const col = m.x0 === 63 && m.beds > 2, n = m.beds;
    if (m.iso) add('bed', m.x0 + 1.2, m.y1 - 2.5, 1, 2.1, 0.65);
    else if (n === 1 || n === 2) { const long = m.x0 === 63; for (let i = 0; i < n; i++) long ? add('bed', m.x1 - 2.4, cy - 1.8, 2.1, 1, 0.65) : add('bed', m.x0 + w * (i + 0.5) / n - 0.5, m.y1 - 2.5, 1, 2.1, 0.65); }
    else if (col) for (let i = 0; i < n; i++) add('bed', m.x1 - 2.4, m.y0 + h * (i + 0.5) / n - 0.5, 2.1, 1, 0.65);
    else for (let i = 0; i < n; i++) add('bed', m.x0 + w * (i + 0.5) / n - 0.5, m.y1 - 2.5, 1, 2.1, 0.65);
  } else if (m.bays) for (let i = 0; i < m.bays; i++) add('bed', m.x0 + (w - 1.5) * (i + 0.5) / m.bays - 0.2, north ? m.y1 - 2.5 : m.y0 + 0.4, 1, 2.1, 0.65);
  if (/^Clinic|ECG|Cardiology|Treatment/.test(m.name)) {
    const wall = north ? m.y1 - 1.3 : m.y0 + 0.5; add('desk', m.x0 + 0.9, wall, 1.6, 0.8); add('chair', m.x0 + 1.4, north ? wall - 0.8 : wall + 1, 0.5, 0.5, 0.45); add('couch', m.x1 - 1.2, north ? m.y1 - 2.4 : m.y0 + 0.4, 0.8, 1.9, 0.7);
  }
  if (/office|Office|Administration$|Finance|affairs|Billing|director|IT office|Pharmacy|Doctors on call|Staff room|Triage/.test(m.name)) {
    const n = Math.max(1, Math.floor((w - 1) / 3));
    for (let i = 0; i < n; i++) { const x = m.x0 + 0.9 + i * 3; add('desk', x, north ? m.y1 - 2 : Math.max(m.y0 + 1.2, 1.2), 1.6, 0.8); add('chair', x + 0.5, (north ? m.y1 - 2 : Math.max(m.y0 + 1.2, 1.2)) + 0.95, 0.5, 0.5, 0.45); }
  }
  if (m.name === 'Pharmacy') for (let i = 0; i < 3; i++) add('shelf', m.x0 + 0.5 + i * 1.3, m.y0 + 1.6, 0.4, 2.2, 1.9);
  if (/nurse station|Nurse station/.test(m.name)) { const y = north ? m.y0 + 0.9 : m.y1 - 1.5, l = Math.min(4.4, w - 2.2); add('counter', cx - l / 2, y, l, 0.6, 1.05); add('chair', cx - 1.2, north ? y + 0.9 : y - 0.8, 0.5, 0.5, 0.45); add('chair', cx + 0.6, north ? y + 0.9 : y - 0.8, 0.5, 0.5, 0.45); }
  // Long narrow stores have their door near the west corner, so the shelf stands along the east wall.
  if (/store|Store|utility|Drug room|Blood|Linen|Sterile|Waste/.test(m.name)) for (let x = m.x0 + 0.6; x < m.x1 - 1.2 && o.length < 8; x += 2) add('shelf', w < 3.2 && h > 7 ? m.x1 - 0.65 : x, north ? m.y1 - 2.6 : m.y0 + 0.5, 0.5, Math.min(2, h - 2), 1.9);
  if (m.name === 'Dirty utility') { add('scanner', m.x1 - 0.9, m.y0 + 3, 0.7, 0.7, 1.4); add('basin', m.x1 - 0.8, m.y0 + 4, 0.6, 0.5, 0.9); }
  if (m.name === 'Cleaner room') { add('shelf', m.x0 + 0.3, m.y1 - 0.8, 1.6, 0.5, 1.9); add('basin', m.x0 + 0.25, m.y0 + 1.1, 0.5, 0.5, 0.6); }
  if (m.name === 'Anteroom') { add('basin', m.x0 + 0.2, m.y0 + 1.4, 0.4, 0.5, 0.85); add('cart', m.x1 - 0.6, m.y0 + 1.2, 0.4, 0.9, 1.3); }
  if (m.name === 'Ensuite') { add('wc', m.x1 - 0.7, m.y0 + 0.3, 0.4, 0.6, 0.45); add('basin', m.x0 + 0.2, m.y0 + 0.4, 0.5, 0.4, 0.85); add('mat', m.x1 - 1, m.y1 - 1.9, 0.8, 0.8, 0.03); }
  if (/Meeting|Board|Training/.test(m.name)) { add('table', cx - 1.6, cy - 0.6, 3.2, 1.2); for (let i = 0; i < 4; i++) { add('chair', cx - 1.5 + i * 0.85, cy + 0.75, 0.45, 0.45, 0.45); add('chair', cx - 1.5 + i * 0.85, cy - 1.2, 0.45, 0.45, 0.45); } }
  if (/Lobby|lounge|Relatives|Day room|Administration lobby/.test(m.name)) {
    const rows = m.id === 'F1-LOB' ? [[11, 9], [11, 10.2], [11, 16.6], [11, 17.8]] : w > 14 ? [[3, 9], [3, 17], [11, 9], [11, 17]] : [[m.x0 + 1, m.y1 - 1.6]];
    for (const [x, y] of rows) for (let i = 0; i < (w > 14 ? 8 : 5); i++) add('chair', x + i * 0.75, y, 0.55, 0.55, 0.45);
  }
  if (m.id === 'F1-LOB') add('counter', 5.2, 12.5, 4.4, 0.7, 1.1);
  if (m.name === 'Cafe') { add('counter', m.x0 + 0.8, m.y0 + 0.8, 5, 0.7, 1.05); for (let i = 0; i < 3; i++) add('table', m.x0 + 1 + i * 2, 3.6, 0.8, 0.8); }
  if (m.name === 'Laboratory') for (let i = 0; i < 3; i++) add('bench', m.x0 + 1.2 + i * 4.3, 1, 3.2, 0.9, 0.9);
  if (m.name === 'Radiology') { add('scanner', m.x0 + 1, 1.2, 2, 2, 1.8); add('couch', m.x0 + 3, 1.85, 2.2, 0.7, 0.9); add('desk', m.x0 + 4.7, 4.4, 1.6, 0.8); }
  if (m.id === 'F1-TRE') { add('couch', m.x0 + 3.6, 0.4, 0.8, 1.9, 0.7); add('shelf', m.x1 - 2.2, m.y1 - 0.7, 1.2, 0.5, 1.9); add('cart', m.x0 + 4.7, 0.5, 0.6, 0.6, 1); }   // second couch, cabinet with sterile sets, dressing cart
  if (/^WC/.test(m.name)) for (let i = 0; i < 3; i++) { add('wc', m.x0 + 0.2, m.y1 - 0.9 - i * 1.2, 0.6, 0.4, 0.45); if (i < 2) add('basin', m.x1 - 0.55, m.y0 + 2 + i * 0.8, 0.4, 0.5, 0.85); }
  if (/^Accessible WC/.test(m.name)) { add('wc', m.x0 + 0.9, m.y1 - 0.8, 0.4, 0.6, 0.45); add('basin', m.x0 + 0.15, m.y0 + 3, 0.4, 0.5, 0.85); add('couch', m.x0 + 0.15, m.y0 + 1.1, 0.6, 1.3, 0.85); }
  if (/Server|Network/.test(m.name)) { add('rack', m.id === 'K15' ? 54.9 : 57.7, 11.9, 0.7, 5.4, 2); if (m.id === 'K15') add('rack', 57.7, 14, 0.7, 3, 2); }
  if (m.name === 'Electrical room') { add('rack', m.x0 + 1, m.y1 - 1, 4.5, 0.6, 2); add('scanner', m.x0 + 1, m.y0 + 0.5, 2.4, 1.1, 1.5); }
  if (m.wet) for (let i = 0; i < m.wet; i++) { add('wc', m.x0 + 2 + i * 1.05, m.y1 - 0.8, 0.4, 0.6, 0.45); if (i < 3) add('basin', m.x0 + 2 + i * 1.05, m.y0 + 0.2, 0.5, 0.4, 0.85); }
  if (m.name === 'Prayer room') { const a = require('./design').qibla, s = Math.sin(a * Math.PI / 180), c = Math.cos(a * Math.PI / 180); for (const r of [-0.75, 0.75]) for (let i = -2; i <= 2; i++) o.push({ t: 'mat', x: cx + r * s + i * 0.85 * c - 0.35, y: cy + 0.35 + r * c - i * 0.85 * s - 0.6, w: 0.7, h: 1.2, z: 0.05, a }); }   // two rows that face Makkah
  if (m.name === 'Staff changing') for (let i = 0; i < 6; i++) add('shelf', m.x0 + 0.5 + i * 1, m.y1 - 0.8, 0.8, 0.5, 1.8);
  return o;
}
module.exports = { furnish, bath };
