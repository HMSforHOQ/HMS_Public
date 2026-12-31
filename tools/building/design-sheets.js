// Sheets for the cover, the screens, the garden and the ways of people and goods. Called by drawings.js.
const fs = require('fs'), path = require('path'), B = require('./building'), P = require('./design');

module.exports = ({ sheet, sheets, grid, plan, label, wrap, dim, garden, lattice, hatchMark, C }) => {
  const { NAVY, TEAL, DEEP, MUTED, RED, BLUE, LINE } = C, WOOD = '#8A5A2B', ST = B.STOREY, pct = v => (v * 100).toFixed(0) + '%';
  const dimV = (g, x, y0, y1, t) => { g.line(x, y0, x, y1, MUTED, 0.13); for (const y of [y0, y1]) g.line(x - 0.7, y + 0.7, x + 0.7, y - 0.7, MUTED, 0.25); g.text(t, x - 0.8, (y0 + y1) / 2, 2, { a: 'middle', rot: -90, c: MUTED }); };

  // ---------- Screens ----------
  {
    const g = sheet('A-07', 'Screens on the sunny sides', 0, 'architectural'); g.floors = [1, 2, 3];
    // west elevation 1:200, the north end is on the left
    const k = 5, base = 104, X = y => 30 + (B.D - y) * k, Y = z => base - z * k, H = 3 * ST; g.h('West elevation, 1:200', 14, 20);
    g.rect(X(12), Y(H + 2.7), 2.7 * k, 2.7 * k, '#E3E8EE', NAVY, 0.2).rect(X(17.7), Y(H + 2.6), 3 * k, 2.6 * k, '#E3E8EE', NAVY, 0.2);
    g.rect(X(B.D), Y(H + 1.1), B.D * k, (H + 1.1) * k, '#F7F8FA', NAVY, 0.35).line(14, base, 178, base, NAVY, 0.7);
    for (let i = 0; i <= 3; i++) g.line(X(B.D) - 3, Y(i * ST), X(0), Y(i * ST), MUTED, 0.13, '2 1').text(`+${(i * ST).toFixed(2)}`, 14, Y(i * ST) - 0.8, 2.2);
    const [a, b] = [B.GY[1], B.GY[4]]; g.rect(X(b), Y(H + 1.1), (b - a) * k, (ST) * k, '#DDEFD6', NAVY, 0.25).text('Roof garden, open', X(13.5), Y(2 * ST + 2.6), 2.6, { a: 'middle', b: 1, c: '#2F5D23' }).rect(X(b), Y(2 * ST + 1.1), (b - a) * k, 1.1 * k, '#F7F8FA', NAVY, 0.25);
    B.floors.forEach((f, i) => { for (const w of B.windows(f)) if (!w.h && w.x === 0) g.rect(X(w.y + w.w / 2), Y(i * ST + 2.8), w.w * k, 1.9 * k, '#DCE9FB', BLUE, 0.2); for (const s of P.screens(f)) if (s.side === 'west') { lattice(g, X(s.y + s.w / 2), Y(i * ST + s.z1), s.w, s.z1 - s.z0, k); if (s.hatch) hatchMark(g, X(s.y), Y(i * ST + 1.8), 2); } });
    // one screen 1:40
    const q = 25, sx = 205, sy = 104, w = 4.2; g.h('One screen, 1:40', 196, 14); g.rect(sx + 0.3 * q, sy - 2.8 * q, 3.6 * q, 1.9 * q, '#DCE9FB', BLUE, 0.3);
    lattice(g, sx, sy - 3.3 * q, w, 3, q); g.rect(sx, sy - 3.3 * q, w * q, 3 * q, 'none', WOOD, 0.9); g.line(sx - 6, sy, sx + w * q + 12, sy, NAVY, 0.6).text('floor', sx - 6, sy + 3.5, 2.1, { c: MUTED });
    dim(g, sx, sy - 3.3 * q - 3, sx + w * q, sy - 3.3 * q - 3, w); dimV(g, sx + w * q + 6, sy, sy - 0.3 * q, '0.30'); dimV(g, sx + w * q + 6, sy - 0.3 * q, sy - 3.3 * q, '3.00');
    // one tile 1:10
    const t = P.TILE * 100, tx = 22, ty = 128, pt = (p, x, y) => p.map(([u, v], i) => (i ? 'L' : 'M') + (tx + (u + x) * t).toFixed(2) + ' ' + (ty + (v + y) * t).toFixed(2)).join('') + 'Z'; g.h('One piece of the pattern, 1:10', 14, 120);
    g.raw(`<clipPath id="tile"><rect x="${tx}" y="${ty}" width="${t}" height="${t}"/></clipPath><g clip-path="url(#tile)"><path fill-rule="evenodd" fill="#A8743A" stroke="${WOOD}" stroke-width="0.2" d="M${tx} ${ty}h${t}v${t}h${-t}Z${pt(P.star, 0, 0)}${[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => pt(P.cross, x, y)).join('')}"/></g>`).rect(tx, ty, t, t, 'none', NAVY, 0.2); dim(g, tx, ty + t + 5, tx + t, ty + t + 5, P.TILE); g.text(`Star radius ${(P.STAR * P.TILE * 100).toFixed(0)} cm. Open part ${pct(P.openPart)}.`, tx, ty + t + 11, 2.3).text('Aluminium sheet 4 mm, bronze colour, edges filed smooth.', tx, ty + t + 15, 2.3);
    // section 1:50
    const e = 20, wx = 122, fy = 206, Z = z => fy - z * e; g.h('Section, 1:50', 104, 120); g.rect(wx - 3, Z(0), 50, 5, '#B9C0C8', NAVY, 0.25).rect(wx - 3, Z(3.9), 50, 5, '#B9C0C8', NAVY, 0.25); for (const [u, v] of [[0, 0.9], [2.8, 3.65]]) g.rect(wx, Z(v), 6, (v - u) * e, '#DDE2E7', NAVY, 0.25); g.rect(wx + 2.4, Z(2.8), 1.2, 1.9 * e, '#CFE2F8', BLUE, 0.3);
    const ox = wx - P.OUT * e; g.rect(ox - 0.5, Z(3.3), 1, 3 * e, '#A8743A', WOOD, 0.2); for (const z of [0.4, 3.2]) g.rect(ox, Z(z) - 0.5, P.OUT * e, 1, NAVY, 'none', 0); for (const z of [3.2, 2.5, 1.8]) g.line(ox - 11, Z(z + 0.55), ox, Z(z), '#E0A100', 0.5); g.text('sun', ox - 11, Z(3.95), 2.1, { c: '#A86400', b: 1 }); dim(g, ox, Z(0) + 9, wx, Z(0) + 9, P.OUT); g.text('room', wx + 25, Z(1.6), 2.4, { a: 'middle', c: MUTED }).text('gap to clean', ox + 1, Z(0) + 13, 2).text('and to cool', ox + 1, Z(0) + 16, 2);
    // tables
    const T = [['21 Jun, 12:00', 'south', 172, 12], ['21 Mar, 12:00', 'south', 80, 12], ['21 Dec, 12:00', 'south', 355, 12], ['21 Jun, 16:00', 'west', 172, 16], ['21 Mar, 16:00', 'west', 80, 16], ['21 Jun, 8:00', 'east', 172, 8]]; g.h('Direct sun on the glass', 184, 120);
    g.table(184, 124, [['Time', 27], ['Side', 14], ['Sun height', 20], ['Bare window', 23], ['0.60 m shade', 24], ['Screen', 16]], T.map(([n, s, d, h]) => [n, s, P.sunAt(d, h).alt.toFixed(0) + '°', pct(P.sunOnGlass(s, d, h)), pct(P.sunOnGlass(s, d, h, { shade: 0.6 })), pct(P.sunOnGlass(s, d, h, { screen: true }))]));
    g.text('A shade above the window works in summer in the south. In the west and east the sun is low,', 184, 156, 2.3).text('so only a screen helps. On the first floor the two south windows have solar cells in the glass: sheet E-06.', 184, 160, 2.3);
    const all = B.floors.map(f => P.screens(f)), cnt = (i, s) => all[i].filter(v => v.side === s).length; g.h('Number of screens', 184, 170); g.table(184, 174, [['Side', 27], ['Floor 1', 16], ['Floor 2', 16], ['Floor 3', 16], ['Area', 18]], ['south', 'west', 'east'].map(s => [s, ...[0, 1, 2].map(i => cnt(i, s) || '-'), all.flat().filter(v => v.side === s).reduce((m, v) => m + v.w * (v.z1 - v.z0), 0).toFixed(0) + ' m²']));
    g.h('Notes', 184, 200).notes(184, 206, ['The star and the cross are an old pattern of the region. This drawing of it was made for the project.', 'Privacy: by day people see out through the holes, but it is hard to see in.', 'Red triangle: this screen opens to the side, so that the fire service can reach the window.', 'The 0.60 m gap lets warm air rise and gives room to clean the glass. A net at the bottom keeps birds out.', 'No screens in the north: there is little sun, and the operating rooms have small windows.', `Sun: solar time in ${P.SITE.name}, ${P.SITE.lat}° north. No clouds, no reflected light.`, 'The numbers are for the direct sun only. An energy model must confirm the saving.'], 2.3, 4);
  }

  // ---------- Garden ----------
  {
    const g = sheet('A-08', 'Courtyard garden', 100, 'architectural'), c = B.courtyard, G = P.garden; g.floors = [1]; g.part = [[c.x0, c.y0, c.x1, c.y1]]; g.ox = 40 - c.x0 * 10; g.oy = 38 + c.y1 * 10; g.h('Garden plan, 1:100', 14, 20); garden(g);
    for (const w of B.walls(B.floors[0])) { const x0 = Math.max(w.x0, c.x0), x1 = Math.min(w.x1, c.x1), y0 = Math.max(w.y0, c.y0), y1 = Math.min(w.y1, c.y1); if (x1 < x0 || y1 < y0 || (x1 === x0 && y1 === y0) || !([c.y0, c.y1].includes(w.y0) && w.y0 === w.y1 || [c.x0, c.x1].includes(w.x0) && w.x0 === w.x1)) continue; g.mpoly([[x0, y0], [x1, y1]], NAVY, 2); }
    for (const w of B.windows(B.floors[0])) if (w.y === c.y0 || w.y === c.y1) g.mpoly([[w.x - w.w / 2, w.y], [w.x + w.w / 2, w.y]], '#fff', 1.6).mpoly([[w.x - w.w / 2, w.y], [w.x + w.w / 2, w.y]], BLUE, 0.4);
    for (const [x, y, w] of G.doors) { g.mpoly([[x - w / 2, y], [x + w / 2, y]], '#fff', 2.1).mtext(y > 14 ? 'Door, east compartment' : 'Door, west compartment', x, y + (y > 14 ? 0.35 : -0.55), 2.3, { b: 1, c: DEEP }); }
    for (const [x, y] of G.lights) g.circ(g.X(x), g.Y(y), 0.9, '#FFE08A', '#A86400', 0.2);
    const l = G.loop; g.mrect(l.x0 + 0.75, l.y0 + 0.75, l.x1 - 0.75, l.y1 - 0.75, 'none', DEEP, 0.25, 'stroke-dasharray="3 1.5"'); dim(g, g.X(c.x0), g.Y(c.y0) + 13, g.X(c.x1), g.Y(c.y0) + 13, c.x1 - c.x0); dimV(g, g.X(c.x0) - 7, g.Y(c.y0), g.Y(c.y1), (c.y1 - c.y0).toFixed(2)); dimV(g, g.X(38.6), g.Y(l.y0), g.Y(l.y0 + l.w), l.w.toFixed(2));
    const tag = (n, x, y) => g.circ(g.X(x), g.Y(y), 2.4, NAVY, '#fff', 0.3).text(n, g.X(x), g.Y(y) + 1, 2.6, { a: 'middle', b: 1, c: '#fff' });
    [[1, 33.3, 11.25], [2, 42, 13.5], [3, 40, 14.75], [4, 33, 13.5], [5, 45.6, 15.75], [5, 48.1, 15.75], [5, 50.3, 15.75], [6, 46.6, 14.75], [7, 35.4, 13.5], [8, 37, 17.12], [9, 39.5, 11.9]].forEach(v => tag(...v));
    const loop = 2 * (l.x1 - l.x0 - l.w + l.y1 - l.y0 - l.w); g.h('Parts', 14, 148).table(14, 152, [['No', 9], ['Part', 36], ['What it is for', 84]], [
      [1, 'Path, 1.50 m wide', `A round of ${loop.toFixed(0)} m without steps. A wheelchair can turn round anywhere.`], [2, 'Star square', 'Meeting place. The same star as on the screens.'], [3, 'Benches', `${G.benches.length} benches with arms and a back, two of them face each other.`], [4, 'Raised beds, 0.70 m', 'Herbs to smell and touch from a wheelchair.'], [5, 'Walking lane', 'Slabs, gravel and wood, to practise walking after an operation.'], [6, 'Handrail, 0.90 m', 'Along the whole walking lane.'], [7, 'Trees', `${G.trees.length} small trees. No tree stands in front of a door.`], [8, 'Planting strip', 'Keeps people away from the glass of the corridor.'], [9, 'Low lights', 'Warm light on the ground, no light into the rooms.']]);
    const wall = 3 * ST + 1.1, D = c.y1 - c.y0, lit = d => { const s = P.sunAt(d, 12); return Math.max(0, 1 - wall / Math.tan(s.alt * Math.PI / 180) / D); }; g.h('Sun on the ground at 12:00', 152, 148).table(152, 152, [['Day', 22], ['Sun height', 22], ['Ground in the sun', 30]], [['21 June', 172], ['21 March', 80], ['21 December', 355]].map(([t, d]) => [t, P.sunAt(d, 12).alt.toFixed(0) + '°', pct(lit(d))]));
    g.notes(152, 173, [`The walls are ${wall.toFixed(1)} m high: full sun at noon in summer, shade in winter.`, 'Choose plants that live with both. The trees shade the benches.'], 2.3, 4);
    g.h('Notes', 240, 148).notes(240, 154, ['No fountain and no open water: fine drops can carry', 'Legionella, and that is a danger for weak patients.', 'Water comes to the roots through drip pipes.', 'No plants with thorns, poison or much pollen.', 'Weak patients from intensive care and isolation', 'look at the garden, but do not go in.', 'The paving falls 1:80 to a drain at each end.', 'Two doors, one to each smoke compartment.', 'The doors close at night and open in a fire alarm.'], 2.3, 4);
    g.scalebar(14, 200).north(326, 208);
  }

  // ---------- Ways ----------
  for (const f of B.floors) {
    const g = sheet(`R-0${f.n}`, `${f.name} ways of people and goods`, 250, 'routes'); grid(g); plan(g, f, true);
    const list = P.ways.filter(w => w.floor === f.n), arrow = ([a, b], [x, y], c) => { const r = Math.atan2(-(y - b), x - a) * 180 / Math.PI; g.raw(`<path d="M0 0 L-3 1.4 L-3 -1.4 Z" fill="${c}" transform="translate(${g.X(x)} ${g.Y(y)}) rotate(${r.toFixed(1)})"/>`); };
    list.forEach(w => { const c = P.KINDS[w.kind][1], n = w.pts.length; g.mpoly(w.pts, '#fff', 1.5); g.mpoly(w.pts, c, 0.75, w.kind === 'dirty' ? '2 0.9' : null); g.circ(g.X(w.pts[0][0]), g.Y(w.pts[0][1]), 0.9, c, '#fff', 0.2); arrow(w.pts[n - 2], w.pts[n - 1], c); });
    for (const m of f.rooms) label(g, m, [], 1.9);
    // number on the longest part of the way, moved until it is free
    const used = []; list.forEach((w, i) => { let best = null; for (let k = 1; k < w.pts.length; k++) { const [a, b] = [w.pts[k - 1], w.pts[k]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const q of [0.5, 0.35, 0.65, 0.2, 0.8]) { const p = [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q], free = Math.min(9, ...used.map(u => Math.hypot(u[0] - p[0], u[1] - p[1]))); const v = Math.min(d, 12) + free * 4; if (!best || v > best[0]) best = [v, p]; } } used.push(best[1]); g.circ(g.X(best[1][0]), g.Y(best[1][1]), 1.9, P.KINDS[w.kind][1], '#fff', 0.35).text(i + 1, g.X(best[1][0]), g.Y(best[1][1]) + 0.85, 2.3, { a: 'middle', b: 1, c: '#fff' }); });
    g.h('Ways', 14, 178).table(14, 182, [['No', 8], ['Group', 38], ['Way', 68], ['Length', 16]], list.map((w, i) => [i + 1, P.KINDS[w.kind][0], w.name, w.metres.toFixed(0) + ' m']));
    g.h('Groups', 156, 178); Object.values(P.KINDS).forEach(([t, c], i) => g.line(156, 184 + i * 5.2, 166, 184 + i * 5.2, c, 0.9, i === 4 ? '2 0.9' : null).text(t, 169, 184.8 + i * 5.2, 2.4));
    const notes = { 1: ['Patients from the emergency go round the east side to the bed lift, so', 'they do not pass the lobby.', 'Goods come in and waste goes out through the service entrance in the', 'east. No one carries them through a public room.', 'Waste goes at fixed hours, in closed trolleys, after the deliveries.'], 2: ['One lift is for visitors, the other for beds, staff and goods.', 'Used goods leave the dirty utility in closed trolleys at fixed hours.', 'The west corridor is shared by three groups. It is the narrow point', 'of this floor: no beds and trolleys in the visiting hours if possible.', 'The clean utility and the dirty utility have their own doors.'], 3: ['Visitors go round the south side, so they do not pass the operating', 'rooms. It is longer, but the signs show the way.', 'Clean and used instruments go round opposite sides of the courtyard.', 'Sterile services has two doors: used instruments go in through the', 'west door, clean ones leave through the east door.'] }[f.n];
    g.h('Rules', 210, 178).notes(210, 184, [...notes, 'A script checks that no way goes through a wall, and that beds and', 'goods stay out of the public rooms.'], 2.3, 4); g.scalebar(244, 236).north(326, 206);
  }

  // ---------- Cover ----------
  {
    const g = sheet('A-00', 'Cover and list of sheets', 0, 'architectural'), pic = path.join(__dirname, '../../media/screenshots/building_3d.jpg'), cover = path.join(__dirname, '../../media/screenshots/building_cover.jpg'), img = fs.existsSync(cover) ? cover : pic;
    g.text('Hospital building', 14, 26, 11, { b: 1 }).text('Three floors, 24 beds, two operating rooms. Drawings of the Hospital Management System project.', 14, 34, 3.4, { c: MUTED });
    if (fs.existsSync(img)) g.raw(`<image href="data:image/jpeg;base64,${fs.readFileSync(img).toString('base64')}" x="14" y="42" width="318" height="128" preserveAspectRatio="xMidYMid slice"/>`);
    const NAME = { A: 'Architectural', R: 'Ways of people and goods', C: 'Civil', S: 'Structural', F: 'Fire', M: 'Mechanical', E: 'Electrical', N: 'Network' }, groups = Object.keys(NAME).map(k => [NAME[k], sheets.filter(s => s.no[0] === k).sort((a, b) => a.no.localeCompare(b.no))]);
    const col = [[0], [1, 2, 3], [4, 5], [6, 7]]; col.forEach((ids, c) => { let y = 181; for (const i of ids) { const [t, l] = groups[i], x = 14 + c * 80; g.text(t, x, y, 3, { b: 1, c: DEEP }); y += 5; for (const s of l) { g.text(s.no, x, y, 2.2, { b: 1 }); wrap(s.title, 46).forEach((q, j) => { g.text(q, x + 10, y, 2.2); if (j < wrap(s.title, 46).length - 1) y += 3.2; }); y += 4.1; } y += 3.5; } });
    const rooms = B.floors.flatMap(f => f.rooms).filter(m => m.kind !== 'corridor' && m.kind !== 'core').length, area = B.floors.reduce((s, f) => s + f.rooms.reduce((q, m) => q + (m.garden ? 0 : B.area(m)), 0), 0);
    g.line(14, 254, 332, 254, LINE); [[`${area.toFixed(0)} m²`, 'floor area'], [rooms, 'rooms'], ['70 x 27 m', 'building'], [`${ST.toFixed(2)} m`, 'storey'], [sheets.length, 'sheets'], [B.floors.flatMap(f => f.rooms).reduce((s, m) => s + (m.beds || 0), 0), 'beds']].forEach(([v, t], i) => g.text(v, 14 + i * 54, 264, 5, { b: 1 }).text(t, 14 + i * 54, 269, 2.4, { c: MUTED }));
  }
};
