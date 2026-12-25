// The sheets that show whole systems: roof, section, fire, power, medical gas and network riser. Called by drawings.js.
const B = require('./building'), F = require('./fire'), { furnish } = require('./furniture');
const wide = m => m.x1 - m.x0, deep = m => m.y1 - m.y0;

module.exports = ({ sheet, grid, plan, label, wrap, tree, flow, power, DIRTY, C }) => {
  const { NAVY, TEAL, DEEP, MUTED, RED, BLUE, AMBER, LINE, FILL } = C, ORANGE = '#D9730D', GREEN = '#0B8A3A', PURPLE = '#7B3FC4', ST = B.STOREY;
  const roomOf = id => B.floors.flatMap(f => f.rooms).find(m => m.id === id);
  // A box with a bold first line and smaller lines below it
  const card = (g, x, y, w, h, t, lines = [], o = {}) => { g.rect(x, y, w, h, o.f || '#fff', o.c || NAVY, 0.3, 'rx="0.8"'); const z = o.z || 2.3, y0 = y + (h - (lines.length * 3 + z)) / 2 + z * 0.85; g.text(t, x + w / 2, y0, z, { a: 'middle', b: 1, c: o.tc }); lines.forEach((l, i) => g.text(l, x + w / 2, y0 + 3.1 * (i + 1), 1.9, { a: 'middle', c: o.tc || MUTED })); };
  const dot = (g, x, y, c = NAVY) => g.circ(x, y, 0.8, c, 'none');

  // ---------- Fire ----------
  for (const f of B.floors) {
    const g = sheet(`F-0${f.n}`, `${f.name} fire plan`, 250, 'fire'), b = F.barrier[f.n], c = B.courtyard; grid(g); plan(g, f, true);
    const tint = (x0, y0, x1, y1, w) => { if (x1 > x0) g.mrect(x0, y0, x1, y1, w ? '#FDF3E1' : '#E6F1FB', 'none', 0); };
    // compartments below the walls
    const wallsNow = g.s.splice(0); const gridPart = wallsNow;
    for (const m of f.rooms) { if (m.garden) { g.mrect(m.x0, m.y0, m.x1, m.y1, '#EEF6E9', 'none', 0); continue; } if (m.y0 > 9 && m.y1 < 18) { tint(m.x0, m.y0, m.x1, m.y1, m.x0 < 35); continue; } const x = m.y0 + m.y1 > 27 ? b.n : b.s; tint(m.x0, m.y0, Math.min(m.x1, x), m.y1, true); tint(Math.max(m.x0, x), m.y0, m.x1, m.y1, false); }
    g.s.push(...gridPart.filter(t => !/fill="(#fff|#F6FAF3|#DDEFD6)" stroke="none"/.test(t)));
    // sprinklers and detectors
    let heads = 0, smoke = 0; const gas = m => /Server|Network|Electrical/.test(m.name);
    for (const m of f.rooms) {
      if (m.garden) continue; const nx = Math.ceil(wide(m) / 4), ny = Math.ceil(deep(m) / 4), sx = Math.ceil(wide(m) / 9), sy = Math.ceil(deep(m) / 9);
      if (!gas(m) && !m.lifts) for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { g.circ(g.X(m.x0 + wide(m) * (i + 0.5) / nx), g.Y(m.y0 + deep(m) * (j + 0.5) / ny) - (nx === 1 && j === (ny - 1) / 2 ? 3.4 : 0), 0.5, '#fff', BLUE, 0.25); heads++; }
      for (let i = 0; i < sx; i++) for (let j = 0; j < sy; j++) { const x = g.X(m.x0 + wide(m) * (i + 0.5) / sx) + (m.kind === 'corridor' ? 3.6 : 2.2), y = g.Y(m.y0 + deep(m) * (j + 0.5) / sy) + (deep(m) < 2.9 ? 2.4 : 3.4); if (wide(m) > 1.5) g.rect(x - 0.6, y - 0.6, 1.2, 1.2, '#F3D9F7', PURPLE, 0.2); smoke++; }
      if (gas(m)) g.mrect(m.x0 + 0.15, m.y0 + 0.15, m.x1 - 0.15, m.y1 - 0.15, 'none', PURPLE, 0.3, 'stroke-dasharray="1 0.8"');
    }
    // fire walls: 120 minutes round shafts and stairs, 60 minutes round rooms with a higher risk
    const edges = (m, col, w) => { for (const q of B.walls(f)) { const h = q.y0 === q.y1; if (h && (q.y0 === m.y0 || q.y0 === m.y1)) { const p = Math.max(q.x0, m.x0), r = Math.min(q.x1, m.x1); if (r > p) g.mpoly([[p, q.y0], [r, q.y0]], col, w); } if (!h && (q.x0 === m.x0 || q.x0 === m.x1)) { const p = Math.max(q.y0, m.y0), r = Math.min(q.y1, m.y1); if (r > p) g.mpoly([[q.x0, p], [q.x0, r]], col, w); } } };
    for (const m of f.rooms) if (/Server|Network|Electrical|Waste|store|Linen|Laboratory|Pharmacy|Sterile|Drug/.test(m.name)) edges(m, AMBER, 0.6);
    for (const m of f.rooms) if (m.stairs || m.lifts || m.name === 'Riser') edges(m, RED, 0.9);
    // smoke barrier with a pair of doors in each corridor
    for (const [x, y0, y1, d0, d1] of [[b.n, 17.7, 27, 17.7, B.GY[4]], [b.s, 0, 9.3, B.GY[1], 9.3]]) {
      const my = (d0 + d1) / 2; g.mpoly(d0 === y0 ? [[x, d1], [x, y1]] : [[x, y0], [x, d0]], ORANGE, 1.1, '2.4 0.8');
      for (const [hy, s] of [[d0 + 0.12, 1], [d1 - 0.12, -1]]) { const l = Math.abs(my - hy); g.mpoly([[x, hy], [x + l, hy]], ORANGE, 0.5); g.raw(`<path d="M${g.X(x + l)} ${g.Y(hy)} A${(l * g.k).toFixed(2)} ${(l * g.k).toFixed(2)} 0 0 ${s > 0 ? 0 : 1} ${g.X(x)} ${g.Y(my)}" fill="none" stroke="${ORANGE}" stroke-width="0.25"/>`); }
    }
    const out = F.exits(f), far = F.farthest(f, out.concat(F.own(f))), cab = F.farthest(f, F.cabinets(f)), area = F.compartments(f);
    g.mpoly(far.way, GREEN, 0.7, '1.6 0.8'); g.circ(g.X(far.way[0][0]), g.Y(far.way[0][1]), 1.1, GREEN, '#fff', 0.2);
    for (const m of f.rooms) if (m.kind !== 'corridor' && !/Riser/.test(m.name)) { const cx = (m.x0 + m.x1) / 2, small = wide(m) < 3; wrap(m.name, Math.max(7, Math.floor(wide(m) * 4 / 1.05))).forEach((l, i) => g.text(l, g.X(cx), g.Y((m.y0 + m.y1) / 2) + (small ? 0.4 : 0.6) + i * 2.1, 1.8, { a: 'middle', c: '#2B333C' })); }
    for (const [x, y] of F.cabinets(f)) g.rect(g.X(x) - 1.3, g.Y(y) - 1.3, 2.6, 2.6, RED, '#fff', 0.2).text('H', g.X(x), g.Y(y) + 0.8, 2.1, { a: 'middle', b: 1, c: '#fff' });
    const signs = f.rooms.filter(m => m.stairs).map(m => [m.x0 - 0.9, m.doors[0][1] + 1.35]).concat(f.n === 1 ? [[3.5, 1], [52.5, 1], [68.8, 8.6]] : []);
    for (const [x, y] of signs) { g.rect(g.X(x) - 2.6, g.Y(y) - 1.2, 5.2, 2.4, GREEN, '#fff', 0.2).text('EXIT', g.X(x), g.Y(y) + 0.7, 1.9, { a: 'middle', b: 1, c: '#fff' }); g.circ(g.X(x), g.Y(y) + 2.5, 0.8, '#fff', RED, 0.5); }
    if (f.n === 1) { g.rect(g.X(7.2), g.Y(9) - 1.4, 7, 2.8, NAVY, '#fff', 0.2).text('FACP', g.X(7.2) + 3.5, g.Y(9) + 0.7, 2, { a: 'middle', b: 1, c: '#fff' }); }
    g.mtext('WEST COMPARTMENT', f.n === 3 ? 17 : 10.5, 14.35, 2.1, { b: 1, c: ORANGE, halo: 1 }).mtext('EAST COMPARTMENT', 47, 14.35, 2.1, { b: 1, c: BLUE, halo: 1 });
    g.h('Checked on this floor', 14, 178); g.table(14, 182, [['Item', 50], ['Plan', 24], ['Limit', 24]], [
      ['West smoke compartment', area[0].toFixed(0) + ' m²', F.LIMIT.area + ' m²'], ['East smoke compartment', area[1].toFixed(0) + ' m²', F.LIMIT.area + ' m²'],
      ['Longest way to an exit (green line)', far.metres.toFixed(1) + ' m', F.LIMIT.exit + ' m'], ['Longest way to a hose cabinet', cab.metres.toFixed(1) + ' m', F.LIMIT.cabinet + ' m'],
      ['Sprinkler heads', heads, '4 m apart'], ['Smoke detectors', smoke, '9 m apart']]);
    g.notes(14, 216, ['The way is measured round the walls, from the farthest corner of the farthest room.', 'Patients in bed first move to the other compartment on the same floor. Stairs come after that.', ...(f.n === 1 ? ['Water: 570 l/min for sprinklers and 380 l/min for hoses for 30 minutes is 28.5 m³. The tank keeps 40 m³.', 'Assembly point: the lawn north of the building. FACP: fire alarm panel, seen from the main entrance.'] : f.n === 3 ? ['The roof garden has its way out through the administration lobby.'] : ['The isolation room keeps its exhaust fan running during a fire alarm.'])]);
    g.h('Symbols', 150, 178); const key = [[`<line x1="0" y1="1.2" x2="5" y2="1.2" stroke="${RED}" stroke-width="0.9"/>`, 'Fire wall, 120 minutes'], [`<line x1="0" y1="1.2" x2="5" y2="1.2" stroke="${AMBER}" stroke-width="0.6"/>`, 'Fire wall, 60 minutes'], [`<line x1="0" y1="1.2" x2="5" y2="1.2" stroke="${ORANGE}" stroke-width="1.1" stroke-dasharray="2.4 0.8"/>`, 'Smoke barrier, 60 minutes'], [`<line x1="0" y1="1.2" x2="5" y2="1.2" stroke="${GREEN}" stroke-width="0.7" stroke-dasharray="1.6 0.8"/>`, 'Longest way to an exit'], [`<circle cx="2.5" cy="1.2" r="0.6" fill="#fff" stroke="${BLUE}" stroke-width="0.25"/>`, 'Sprinkler, quick response'], [`<rect x="1.8" y="0.5" width="1.4" height="1.4" fill="#F3D9F7" stroke="${PURPLE}" stroke-width="0.2"/>`, 'Smoke detector'], [`<rect x="1.2" y="0" width="2.6" height="2.6" fill="${RED}"/><text x="2.5" y="2.1" font-size="2.1" font-weight="700" text-anchor="middle" fill="#fff">H</text>`, 'Hose reel and extinguisher'], [`<circle cx="2.5" cy="1.2" r="0.8" fill="#fff" stroke="${RED}" stroke-width="0.5"/>`, 'Alarm button, below the exit sign'], [`<rect x="0" y="0.2" width="5" height="2.2" fill="none" stroke="${PURPLE}" stroke-width="0.3" stroke-dasharray="1 0.8"/>`, 'Clean gas instead of water']];
    key.forEach(([s, t], i) => g.raw(`<g transform="translate(151 ${182 + i * 5})">${s}</g>`).text(t, 159, 184.2 + i * 5, 2.4));
    g.h('Notes', 232, 178).notes(232, 184, ['Doors in the smoke barrier stand open on magnets', 'and close by themselves when the alarm starts.', 'Doors in fire walls have closers and smoke seals.', 'Dampers close the ducts at every fire wall', 'and smoke barrier.', 'Exit signs have their own battery.', 'The limits come from international codes.', 'The civil defence must check the design.'], 2.3, 3.9); g.scalebar(244, 236).north(330, 262);
  }

  // ---------- Electrical single line ----------
  {
    const g = sheet('E-04', 'Electrical single line diagram', 0, 'electrical'), p = power, A = kw => `${p.breaker(kw)} A`, k = v => `${v.toFixed(0)} kW`, ESS = RED;
    const w = (pts, c = NAVY, t = 0.45, d) => g.poly(pts, c, t, d), brk = (x, y, t, c = NAVY) => { g.rect(x - 1.2, y - 1.8, 2.4, 3.6, '#fff', 'none', 0).line(x, y + 1.8, x - 1.5, y - 1.6, c, 0.45).line(x - 0.7, y - 2.4, x + 0.7, y - 1.2, c, 0.3).line(x + 0.7, y - 2.4, x - 0.7, y - 1.2, c, 0.3); if (t) g.text(t, x + 2.4, y + 0.8, 2); };
    const NB = 86, EB = 96; g.h('From the public network to the rooms', 14, 20);
    // normal side
    card(g, 45, 26, 40, 10, 'Public network', ['11 kV, ring with two cables']); w([[65, 36], [65, NB]]); brk(65, 41, '11 kV switch'); g.circ(65, 50.5, 4, '#fff', NAVY, 0.45).circ(65, 55.5, 4, 'none', NAVY, 0.45).text(`Transformer ${p.transformer} kVA`, 71, 52, 2.4, { b: 1 }).text('11 kV / 400 V', 71, 55.4, 2.1);
    w([[65, 65], [36, 65], [36, 72]]); dot(g, 65, 65); card(g, 19, 72, 34, 10, 'Fire pumps', ['own feed, and a diesel pump'], { c: RED }); brk(65, 75, `Main ${A(p.total)}`);
    g.line(20, NB, 330, NB, NAVY, 1.3).text('NORMAL BUS 400 V', 330, NB - 2, 2.4, { a: 'end', b: 1 });
    // emergency side
    for (const [i, x] of [[1, 215], [2, 265]]) { g.circ(x, 38, 7, '#fff', ESS, 0.5).text('G' + i, x, 38.6, 3.2, { a: 'middle', b: 1, c: ESS }).text(`${p.generator} kVA`, x, 42.2, 2, { a: 'middle' }); w([[x, 45], [x, EB]], ESS); brk(x, 60, A(p.generator * 0.9), ESS); }
    card(g, 292, 32, 44, 13, 'Generator control', ['starts both, joins the first', 'ready one in 10 seconds'], { c: ESS });
    g.line(105, EB, 330, EB, ESS, 1.3).text('EMERGENCY BUS 400 V', 330, EB + 4, 2.4, { a: 'end', b: 1, c: ESS }); dot(g, 215, EB, ESS); dot(g, 265, EB, ESS);
    // normal feeders
    const feed = (x, t, kw, lines) => { dot(g, x, NB); w([[x, NB], [x, 128]]); brk(x, 108, A(kw)); card(g, x - 17, 128, 34, 16, t, [...lines, k(kw)]); };
    feed(34, 'Normal sockets', p.normal, ['offices, stores, lobby']); feed(74, 'Cooling, first half', p.ac / 2, ['chiller CH-1']);
    // three emergency branches, each with its own transfer switch
    const branch = (x, no, t, kw, lines, wait) => {
      dot(g, x - 5, NB); w([[x - 5, NB], [x - 5, 108]]); dot(g, x + 5, EB, ESS); w([[x + 5, EB], [x + 5, 108]], ESS); g.rect(x - 11, 108, 22, 11, '#FFF6E3', AMBER, 0.5, 'rx="0.8"').text(no, x, 112.8, 2.5, { a: 'middle', b: 1 }).text(wait, x, 116.6, 2, { a: 'middle' });
      w([[x, 119], [x, 128]]); card(g, x - 21, 128, 42, 16, t, [...lines, `${k(kw)}, ${A(kw)}`], { c: ESS, f: '#FFF8F8' });
    };
    branch(130, 'ATS-1', 'Life safety', p.life, ['way-out lights, alarm, nurse call'], 'within 10 s'); branch(204, 'ATS-2', 'Critical care', p.critical, ['ICU, OR, wards, laboratory'], 'within 10 s'); branch(285, 'ATS-3', 'Equipment', p.equipment, ['lifts, air plant, chiller CH-2'], 'delayed');
    // UPS
    w([[204, 144], [204, 152]]); w([[176, 152], [238, 152]]); dot(g, 204, 152); w([[176, 152], [176, 158]]); w([[238, 152], [238, 158]]); card(g, 160, 158, 32, 12, `UPS ${p.upsSize} kVA`, ['no break, 15 minutes'], { c: RED, f: '#FDECEC' }); card(g, 220, 158, 36, 12, 'Generator sockets', [`amber on E sheets, ${k(p.critical - p.ups)}`], { c: AMBER });
    w([[176, 170], [176, 175]]); w([[138, 175], [214, 175]]); [[138, 'Isolated power', ['4 panels: 2 for ICU,', '2 for operating rooms']], [176, 'Server and network', ['rooms on 3 floors']], [214, 'Emergency', ['with triage and recovery']]].forEach(([x, t, l]) => { w([[x, 175], [x, 179]]); card(g, x - 18, 179, 36, 13, t, l, { c: RED }); });
    w([[130, 144], [130, 150], [104, 150], [104, 158]]); card(g, 84, 158, 40, 12, 'Boards on 3 floors', ['MDB, DB-2, DB-3']); w([[285, 144], [285, 158]]); card(g, 267, 158, 36, 12, 'Roof and lift boards', ['2 lifts, 3 air units']);
    g.h('Demand and machine sizes', 14, 204); g.table(14, 208, [['Group', 38], ['Demand', 18], ['Current', 18], ['Breaker', 18]], [['Life safety', p.life], ['Critical care', p.critical], ['Equipment', p.equipment], ['Normal and cooling', p.normal + p.ac / 2], ['Building', p.total]].map(([t, v]) => [t, k(v), p.amps(v).toFixed(0) + ' A', A(v)]));
    g.notes(14, 236, [`Current = kW / (1.73 x 0.4 kV x 0.9). Breaker = the next size above 110% of it.`, `Transformer: ${p.kva(p.total).toFixed(0)} kVA is needed at 80% load, so ${p.transformer} kVA. Emergency load: ${p.essential.toFixed(0)} kW needs ${p.kva(p.essential).toFixed(0)} kVA,`, `so each generator has ${p.generator} kVA and can carry all of it alone.`]);
    g.h('What happens when the power fails', 170, 204); [['0 s', 'The UPS carries ICU, operating rooms, emergency and servers without a break.'], ['10 s', 'A generator is ready. ATS-1 and ATS-2 change over.'], ['20 s', 'ATS-3 follows, so that the lifts and the chiller do not start at the same moment.'], ['15 min', 'The UPS can wait this long if the first generator does not start.'], ['Later', 'When the public network is back for 5 minutes, the switches go back one by one.'], ['Test', 'Every month, 30 minutes with the real load.'], ['Fuel', '24 hours for one generator at full load, in the tank beside it.']].forEach(([a, b], i) => g.text(a, 170, 210 + i * 4, 2.3, { b: 1 }).text(b, 183, 210 + i * 4, 2.3));
  }

  // Three floors one above the other, for the riser sheets: returns the y of each floor line
  const storeys = (g, x0, x1, top, h) => { const y = {}; for (const f of [3, 2, 1]) { y[f] = top + (4 - f) * h; g.rect(x0, y[f], x1 - x0, 1.6, '#9AA3AE', NAVY, 0.2); g.text(`Floor ${f}`, x0 + 1, y[f] - h + 6.4, 2.8, { b: 1 }).text(`+${((f - 1) * ST).toFixed(2)}`, x0 + 1, y[f] - h + 10, 2.1, { c: MUTED }); } g.rect(x0, top - 1.6, x1 - x0, 1.6, '#9AA3AE', NAVY, 0.2).text('Roof', x0 + 1, top - 3, 2.4, { b: 1 }); return y; };

  // ---------- Medical gas ----------
  {
    const g = sheet('M-04', 'Medical gas diagram', 0, 'mechanical'), GAS = [['O2', 'Oxygen', GREEN], ['MA4', 'Medical air 4 bar', BLUE], ['SA7', 'Surgical air 7 bar', PURPLE], ['VAC', 'Vacuum', AMBER], ['AGSS', 'Used anaesthetic gas', '#5B6470']];
    // [zone, floor, places, outlets per place, valve sets]
    const Z = [['Resuscitation', 1, 2, [4, 2, 0, 2, 0], 2], ['Emergency bays', 1, 4, [4, 2, 0, 2, 0], 2], ['Triage and treatment room', 1, 2, [1, 0, 0, 1, 0], 1], ['Rooms A-101 to A-104', 1, 6, [1, 0, 0, 1, 0], 1],
      ['ICU B-201 and B-202', 2, 2, [4, 2, 0, 4, 0], 2], ['Wards B-203 and B-204', 2, 12, [1, 0, 0, 1, 0], 1], ['Isolation room', 2, 1, [1, 0, 0, 1, 0], 1], ['Operating rooms', 3, 2, [4, 4, 2, 4, 2], 4], ['Recovery', 3, 2, [2, 2, 0, 2, 0], 2], ['Rooms C-303 and C-304', 3, 3, [1, 0, 0, 1, 0], 1]];
    const beds = B.floors.map(f => f.rooms.reduce((s, m) => s + (m.beds || 0), 0)), listed = [1, 2, 3].map(f => Z.filter(z => z[1] === f && !/Resus|Emerg|Triage|Operating|Recovery/.test(z[0])).reduce((s, z) => s + z[2], 0));
    if (beds.join() !== listed.join()) throw new Error(`M-04: beds ${listed} do not match the plan ${beds}`);
    const y = storeys(g, 14, 336, 30, 41), RX = [72, 77, 82, 87, 92]; g.h('Sources, risers and valves', 14, 20);
    g.text('Riser K4', 82, 25, 2.4, { a: 'middle', b: 1 });
    const need = (z, i) => z[3][i] > 0, bottom = 163; GAS.forEach(([s, , c], i) => { const up = Math.max(...Z.filter(z => need(z, i)).map(z => z[1])); g.poly(i === 4 ? [[RX[i], 14.5], [RX[i], y[3] - 8]] : [[RX[i], bottom], [RX[i], y[up] - 30 + i * 4.4]], c, 0.9); g.text(s, RX[i], i === 4 ? 13.5 : bottom - 6 + (i % 2) * 2.6, 1.7, { a: 'middle', b: 1, halo: 1, c }); });
    g.rect(98, 11, 40, 8, '#fff', '#5B6470', 0.3, 'rx="0.8"').text('AGSS fans on the roof', 118, 16, 2.2, { a: 'middle', b: 1 }); g.poly([[RX[4], 15], [98, 15]], '#5B6470', 0.9);
    for (const f of [3, 2, 1]) {
      const zs = Z.filter(z => z[1] === f), W = 57, x0 = 108; GAS.forEach(([, , c], i) => { const last = zs.map((z, j) => need(z, i) ? j : -1).reduce((a, b) => Math.max(a, b)); if (last < 0) return; const yy = i === 4 ? y[f] - 8 : y[f] - 30 + i * 4.4; dot(g, RX[i], yy, c); g.poly([[RX[i], yy], [x0 + last * W + 4 + i * 5, yy]], c, 0.6); zs.forEach((z, j) => { if (!need(z, i)) return; const x = x0 + j * W + 4 + i * 5; dot(g, x, yy, c); g.line(x, yy, x, y[f] - 13, c, 0.6); }); });
      g.rect(96, y[f] - 34, 5, 28, '#fff', NAVY, 0.4).text('floor valves', 99.2, y[f] - 20, 1.9, { a: 'middle', rot: -90 });
      zs.forEach((z, j) => { const x = x0 + j * W; g.rect(x, y[f] - 13, 52, 11.5, '#fff', NAVY, 0.3, 'rx="0.8"').text(z[0], x + 26, y[f] - 9, 2.3, { a: 'middle', b: 1 }).text(`${z[2]} ${/Rooms|Ward|Isolation/.test(z[0]) ? (z[2] > 1 ? 'beds' : 'bed') : z[0][0] === 'T' || z[0][0] === 'O' ? 'rooms' : z[0][0] === 'I' ? 'beds' : 'places'}, ${z[4]} valve ${z[4] > 1 ? 'sets' : 'set'} with alarm`, x + 26, y[f] - 5, 2, { a: 'middle', c: MUTED }); });
    }
    [['Oxygen tank', 'liquid, + 2 bottle banks', 0], ['Medical air', '3 compressors, 4 bar', 1], ['Surgical air', '2 compressors, 7 bar', 2], ['Vacuum', '3 pumps', 3]].forEach(([t, l, i]) => { const x = 13 + i * 44; card(g, x, 171, 40, 11, t, [l], { c: GAS[i][2] }); g.poly([[x + 20, 171], [x + 20, 167 - i * 1.3], [RX[i], 167 - i * 1.3], [RX[i], bottom]], GAS[i][2], 0.9); });
    g.text('Gas plant beside the oxygen tank on sheet C-01, with one spare machine for every type', 192, 178, 2.3, { c: MUTED });
    const tot = [0, 0, 0, 0, 0]; const rows = Z.map(z => { z[3].forEach((q, i) => { tot[i] += q * z[2]; }); return [`${z[1]}`, z[0], z[2], ...z[3].map(q => q || '-'), z[3].reduce((a, b) => a + b, 0) * z[2], z[4]]; });
    g.h('Outlets for each place', 14, 192); g.table(14, 196, [['Floor', 11], ['Area', 44], ['Places', 14], ...GAS.map(q => [q[0], 13]), ['Outlets', 15], ['Valve sets', 18]], [...rows, ['', 'Outlets in the building', '', ...tot, tot.reduce((a, b) => a + b, 0), Z.reduce((s, z) => s + z[4], 0)]]);
    g.h('Lines', 192, 192); GAS.forEach(([s, t, c], i) => g.line(192, 198 + i * 4.6, 202, 198 + i * 4.6, c, 0.9).text(`${s}  ${t}`, 205, 198.8 + i * 4.6, 2.3));
    g.h('Notes', 192, 227).notes(192, 233, ['A valve set stands in the corridor at the door of its area, at a height a nurse can reach.', 'Its alarm shows high and low pressure there and at the nurse station.', 'Two sets: half of the outlets stay on if the other half is closed.', 'The isolation room has its own set, so work there does not touch the ward.', 'Close the valve set of an area only when the fire leader and the nurse agree.', 'Copper pipes for medical gas, joined under nitrogen, tested before use.', 'Pipe sizes need a flow calculation by the gas engineer.']);
  }

  // ---------- Network riser ----------
  {
    const g = sheet('N-04', 'Network riser diagram', 0, 'network'), y = storeys(g, 14, 336, 30, 44), PA = '#007A66', PB = '#D9730D', XB = 70, RK = 118; g.h('Two fibre paths between the floors', 14, 20);
    const up = ST * 1.0, sw = n => B.devices.find(v => v.type === 'switch' && v.floor === n), walk = v => Math.abs(v.x - 29.5) + Math.abs(v.y - 16.2);
    // Path A goes straight up in the network rooms. Path B goes along the corridor to riser K4 and back.
    const lenA = Math.ceil((up + 6) * 1.1), lenB = (a, b) => Math.ceil((walk(sw(a)) + walk(sw(b)) + 2 * (19 - 16) + up + 6) * 1.1);
    g.rect(XB - 8, 30, 16, 3 * 44, 'none', PB, 0.3, 'stroke-dasharray="1.5 0.8"').text('Riser K4', XB, 26.4, 2.4, { a: 'middle', b: 1, c: PB }).text('Network rooms K15, K25, K35', RK + 24, 26.4, 2.4, { a: 'middle', b: 1, c: PA });
    for (const n of [3, 2, 1]) {
      const list = B.devices.filter(v => v.floor === n), top = y[n] - 37, units = [['Fibre panel', '#DDE7EE'], [n === 1 ? 'Routers R1 and R4-Edge' : `Router R${n}`, '#C9D6E2'], [`Switch S${n}, 24 ports`, '#D6EFE9'], [`Wireless control WLC${n}`, '#D6EFE9'], ['Cat6A panel, 24 ports', '#DDE7EE'], ...(n === 1 ? [['Servers HMS-DB, DHCP-DNS', '#E3DCF7']] : []), ['UPS', '#FDECEC']];
      g.rect(RK, top, 48, 34, '#fff', NAVY, 0.6); units.forEach(([t, c], i) => g.rect(RK + 2, top + 2 + i * 4.4, 44, 3.9, c, NAVY, 0.2).text(t, RK + 24, top + 4.8 + i * 4.4, 2.1, { a: 'middle' }));
      g.poly([[RK, top + 4], [XB, top + 4]], PB, 0.9); dot(g, XB, top + 4, PB);
      if (n > 1) { const nx = y[n - 1] - 37; g.poly([[RK + 52, top + 4], [RK + 52, nx + 4]], PA, 1.1); g.text(`A: ${lenA} m`, RK + 53.5, y[n] - 1.2, 2.2, { b: 1, c: PA, halo: 1 }); g.text(`B: ${lenB(n, n - 1)} m`, XB + 1.5, y[n] - 1.2, 2.2, { b: 1, c: PB, halo: 1 }); }
      g.poly([[RK + 48, top + 4], [RK + 52, top + 4]], PA, 1.1); dot(g, RK + 52, top + 4, PA);
      const vl = [...new Set(list.filter(v => v.vlan).map(v => v.vlan))]; vl.forEach((v, i) => { const ds = list.filter(q => q.vlan === v), wired = ds.filter(q => q.port).length, x = 192 + (i % 3) * 48, yy = top + 1 + Math.floor(i / 3) * 17.5; card(g, x, yy, 45, 14.5, `VLAN ${v} ${B.vlans[v][0]}`, [`192.168.${v}.0/24`, `${wired} wired${ds.length - wired ? `, ${ds.length - wired} wireless` : ''}`], { f: '#F7FBFA', c: PA }); });
      g.poly([[RK + 48, top + 12.7], [184, top + 12.7], [184, top + 8], [192, top + 8]], MUTED, 0.4); g.text('Cat6A', 180, top + 15.8, 2, { a: 'middle', c: MUTED });
    }
    g.poly([[XB, y[3] - 33], [XB, y[1] - 33]], PB, 1.1);
    const b0 = y[1]; g.poly([[RK + 10, b0 - 3], [RK + 10, b0 + 8]], BLUE, 0.7); g.poly([[RK + 38, b0 - 3], [RK + 38, b0 + 8]], BLUE, 0.7, '1.5 0.8'); card(g, RK - 8, b0 + 8, 30, 9.5, 'Internet, fibre', ['from the west gate'], { c: BLUE }); card(g, RK + 26, b0 + 8, 30, 9.5, 'Internet, 5G', ['spare line'], { c: BLUE });
    const yT = 188; g.h('Fibre links', 14, yT); g.table(14, yT + 4, [['Link', 20], ['Path', 34], ['Cable', 34], ['Length', 15]], [[3, 2], [2, 1]].flatMap(([a, b]) => [[`R${a} - R${b}`, 'A, network rooms', '12 fibres OM4', lenA + ' m'], [`R${a} - R${b}`, 'B, corridor and K4', '12 fibres OM4', lenB(a, b) + ' m']]));
    g.h('Room to grow', 130, yT); g.table(130, yT + 4, [['Switch', 16], ['Ports used', 20], ['Free', 14], ['Free now', 18]], [1, 2, 3].map(n => { const u = B.devices.filter(v => v.floor === n && v.port).length; return ['S' + n, u, 24 - u, Math.round((24 - u) / 24 * 100) + '%']; }));
    g.notes(14, 222, ['Length = the way of the cable, 3 m in each rack and 10% spare. Each link uses 2 of 12 fibres on each path, so 10 are free.', 'Racks are half empty on the first day. S1 has the fewest free ports, so its rack keeps a place for a second switch.', 'Path A crosses the slab in a sleeve with a fire seal. Path B has its own tray, so one drill cannot cut both.']);
    g.h('Notes', 210, yT).notes(210, yT + 6, ['One cut cable does not stop any floor: the routers use', 'the other path.', 'Copper stays on its own floor and below 90 m. Sheets N-01 to N-03.', 'HMS_Network.pkt shows the links between the floors as serial', 'links on one path, because the course works with serial links.', 'The fibre and the second path are the design for the building.']);
  }

  // ---------- Roof ----------
  {
    const g = sheet('A-05', 'Roof plan', 250, 'architectural'), c = B.courtyard, t = B.floors[2].rooms.find(m => m.garden); grid(g);
    g.mrect(0, 0, B.W, B.D, '#F1F3F5', NAVY, 0.9); g.mrect(0.3, 0.3, B.W - 0.3, B.D - 0.3, 'none', NAVY, 0.25);
    for (const q of [c, t]) { g.mrect(q.x0, q.y0, q.x1, q.y1, '#DDEFD6', NAVY, 0.7); g.mrect(Math.max(0, q.x0 - 0.3), q.y0 - 0.3, Math.min(q.x1 + 0.3, B.W), q.y1 + 0.3, 'none', NAVY, 0.2); }
    tree(g, 33.5, 13.5, 1.8); tree(g, 39, 12.4, 1.5); tree(g, 46, 14.6, 1.8); tree(g, 50.8, 12.6, 1.5); g.mtext('Open to the courtyard, floor 1', 42, 16.3, 2.4, { c: '#2F5D23', halo: 1 }).mtext('Roof garden, floor 3', 7, 13.4, 2.4, { c: '#2F5D23', halo: 1 });
    // falls to two valleys above the corridors
    const V = [7.9, 19.1]; const drains = []; for (const y of V) for (const x of [18, 28, 38, 48, 58, 67]) drains.push([x, y]);
    g.mpoly([[14.5, V[0]], [69.5, V[0]]], '#0F8FB3', 0.4, '3 1').mpoly([[14.5, V[1]], [69.5, V[1]]], '#0F8FB3', 0.4, '3 1').mpoly([[1, 3.2], [13.5, 3.2]], '#0F8FB3', 0.4, '3 1').mpoly([[1, 26.3], [13.5, 26.3]], '#0F8FB3', 0.4, '3 1'); drains.push([4, 3.2], [4, 26.3]);
    const arrow = (x, y0, y1) => { g.mpoly([[x, y0], [x, y1]], '#0F8FB3', 0.25); const s = y1 > y0 ? 1 : -1; g.mpoly([[x - 0.25, y1 - 0.5 * s], [x, y1], [x + 0.25, y1 - 0.5 * s]], '#0F8FB3', 0.25); };
    for (const x of [16.2, 26, 34, 64]) arrow(x, 0.7, 3); for (const x of [22, 34.5, 45, 54, 64.5]) { arrow(x, 26.4, 24); } for (const x of [57, 66]) { arrow(x, 12.5, 9.6); arrow(x, 14.5, 17.4); }
    for (const [x, y] of drains) g.circ(g.X(x), g.Y(y), 1.1, '#fff', '#0F8FB3', 0.4).circ(g.X(x), g.Y(y), 0.4, '#0F8FB3', 'none');
    // walkway from the stair to the plant
    const walk = [[22.7, 10.6], [22.7, 20], [61.5, 20]]; g.mpoly(walk, '#C9B79A', 2.6, null, 'stroke-linejoin="miter"'); g.mpoly([[22.7, 20], [8, 20]].map(([x, y]) => [Math.max(x, 14.6), y]), '#C9B79A', 2.6); g.mpoly([[23.85, 10.6], [22.4, 10.6]], '#C9B79A', 2.6); g.mtext('Walkway', 33, 19.85, 1.9, { halo: 1 });
    for (const q of B.solar) { g.mrect(...q, '#17345C', '#fff', 0.2); }
    for (const [name, x0, y0, x1, y1] of B.roofUnits) { const plant = !/head/.test(name); g.mrect(x0, y0, x1, y1, plant ? '#D6DEE6' : FILL.core, NAVY, 0.45); if (plant && x1 - x0 > 2) g.mpoly([[x0, y0], [x1, y1]], MUTED, 0.12).mpoly([[x0, y1], [x1, y0]], MUTED, 0.12); g.mtext(name, (x0 + x1) / 2, x1 - x0 > 2 ? (y0 + y1) / 2 - 0.2 : y1 + 0.35, 2.4, { b: 1, halo: 1 }); }
    g.mtext('Solar panels', 47.5, 6.4, 2.2, { b: 1, halo: 1 });
    const air = f => f.rooms.filter(m => !m.garden && !/Riser|stairs|lifts/.test(m.name) && !DIRTY.test(m.name)).reduce((s, m) => s + flow(m), 0) / 1000, cold = B.floors.reduce((s, f) => s + f.rooms.reduce((q, m) => q + (m.garden ? 0 : B.area(m) * (m.kind === 'critical' ? 0.22 : /Server|Network/.test(m.name) ? 0.35 : 0.15)), 0), 0);
    const iso = roomOf('F2-ISO'), exh = (flow(iso) + flow(roomOf('F2-ANT')) + flow(roomOf('F2-ENS'))) * 1.15, sun = B.solar.reduce((s, q) => s + (q[2] - q[0]) * (q[3] - q[1]), 0), ef = B.roofUnits.find(u => u[0] === 'EF-1'), near = B.roofUnits.find(u => u[0] === 'AHU-3')[1] - ef[3];
    g.h('Plant', 14, 178); g.table(14, 182, [['Unit', 22], ['Work', 62], ['Size', 32]], [...B.floors.map(f => [`AHU-${f.n}`, `Air for floor ${f.n}${f.n === 3 ? ', HEPA for the operating rooms' : ''}`, air(f).toFixed(1) + ' m³/s']), ['CH-1, CH-2', 'Chillers, each for 60% of the building', Math.ceil(cold * 0.6 / 10) * 10 + ' kW cold'], ['EF-1', 'Isolation room exhaust, HEPA filter, spare fan', Math.ceil(exh / 10) * 10 + ' l/s'], ['Solar panels', `${sun.toFixed(0)} m² at 0.21 kW/m²`, (sun * 0.21).toFixed(0) + ' kW peak']]);
    const roofArea = B.W * B.D - B.area(c) - B.area(t); g.h('Rain', 145, 178).notes(145, 184, [`Roof ${roofArea.toFixed(0)} m² with ${drains.length} drains: ${(roofArea / drains.length).toFixed(0)} m² for each drain.`, 'Falls 1:80 to the lines above the corridors.', 'A second, higher drain beside each one works if it is blocked.', 'The pipes go down beside the columns, then to sheet C-01.']);
    g.h('Notes', 145, 206).notes(145, 212, [`Roof level +${(3 * ST).toFixed(2)}, parapet 1.10 m high on every open edge.`, `The exhaust EF-1 blows up 3 m and is ${near.toFixed(1)} m from the nearest air intake.`, 'Chillers stand on springs above the training room and the IT office.', 'The main stair and one lift go up to the roof for repairs.', 'White gravel on top of the insulation keeps the roof cooler.']);
    g.h('Symbols', 262, 178); [['<circle cx="2.5" cy="1.2" r="1.1" fill="#fff" stroke="#0F8FB3" stroke-width="0.4"/><circle cx="2.5" cy="1.2" r="0.4" fill="#0F8FB3"/>', 'Roof drain'], ['<line x1="0" y1="1.2" x2="5" y2="1.2" stroke="#0F8FB3" stroke-width="0.4" stroke-dasharray="3 1"/>', 'Valley line'], ['<path d="M0 1.2 h4.6 m-1.2 -1 l1.2 1 l-1.2 1" fill="none" stroke="#0F8FB3" stroke-width="0.3"/>', 'Fall'], ['<rect y="0" width="5" height="2.4" fill="#C9B79A"/>', 'Walkway'], ['<rect y="0" width="5" height="2.4" fill="#17345C"/>', 'Solar panel']].forEach(([s, l], i) => g.raw(`<g transform="translate(263 ${182 + i * 5.2})">${s}</g>`).text(l, 271, 184.2 + i * 5.2, 2.4)); g.scalebar(244, 236).north(330, 192);
  }

  // ---------- Detailed section ----------
  {
    const g = sheet('A-06', 'Wall section and ceiling space', 0, 'architectural'), k = 20, x0 = 44, X = y => x0 + (y - 17.7) * k, Y = z => 168 - z * k, CON = '#B9C0C8', INS = '#F9E3A0', q = (a, b, z0, z1, f, c = NAVY, w = 0.25, more) => g.rect(X(a), Y(z1), (b - a) * k, (z1 - z0) * k, f, c, w, more), E = B.GY[4], N = B.D;
    g.h('Section B-B through room B-201 and the north corridor, floor 2, 1:50', 14, 20);
    const slab = z => { q(17.55, 27.15, z - 0.28, z - 0.06, CON); q(17.55, 27.15, z - 0.06, z, '#E4E0D6', NAVY, 0.15); for (const y of [17.7, E, N]) q(y - (y === N ? 0.25 : 0.2), y + (y === N ? 0.15 : 0.2), z - 0.76, z - 0.28, CON); };
    q(17.7, E, 0, 3, '#fff', 'none', 0); q(E, 27, 0, 3, '#FDF6F6', 'none', 0); slab(0); slab(ST);
    // walls
    q(E - 0.1, E + 0.1, 0, ST - 0.76, '#DDE2E7'); for (const [a, b] of [[0, 0.9], [2.8, ST - 0.76]]) { q(26.85, 27.15, a, b, '#DDE2E7'); q(26.97, 27.05, a, b, INS, 'none', 0); } q(26.97, 27.03, 0.9, 2.8, '#CFE2F8', BLUE, 0.3);
    q(17.67, 17.73, 0.15, 3, '#CFE2F8', BLUE, 0.3); q(17.6, 17.8, 3, ST - 0.76, '#DDE2E7'); q(17.6, 17.8, 0, 0.15, '#DDE2E7');
    // ceiling and services
    for (const [a, b] of [[17.8, E - 0.1], [E + 0.1, 26.85]]) { q(a, b, 3, 3.03, '#fff', NAVY, 0.3); for (let y = a + 0.4; y < b; y += 1.2) g.line(X(y), Y(3.03), X(y), Y(ST - 0.28), '#9AA3AE', 0.15); }
    const duct = (a, b, z0, z1, t) => { q(a, b, z0, z1, '#DCE9FB', '#3E7BFA', 0.5); g.line(X(a), Y(z0), X(b), Y(z1), '#3E7BFA', 0.15).line(X(a), Y(z1), X(b), Y(z0), '#3E7BFA', 0.15); if (t) g.text(t, X((a + b) / 2), Y((z0 + z1) / 2) + 0.8, 2, { a: 'middle', b: 1, halo: 1 }); };
    duct(18.15, 19.45, 3.3, 3.7, '1.30 x 0.40'); q(19.62, 20.02, 3.62, 3.7, '#E6D9F5', PURPLE, 0.4); q(19.62, 20.02, 3.32, 3.4, '#D6EFE9', DEEP, 0.4); [[19.66, '#0F8FB3'], [19.8, '#0F8FB3'], [19.94, BLUE]].forEach(([y, c]) => g.circ(X(y), Y(3.17), 0.9, '#fff', c, 0.4)); [[20.14, GREEN], [20.24, BLUE], [20.34, AMBER]].forEach(([y, c]) => g.circ(X(y), Y(3.62), 0.6, c, 'none'));
    q(E + 0.1, 25.2, 3.4, 3.65, '#DCE9FB', '#3E7BFA', 0.4); q(24.9, 25.2, 3.03, 3.4, '#DCE9FB', '#3E7BFA', 0.4); g.line(X(24.8), Y(3), X(25.3), Y(3), '#3E7BFA', 1);
    for (const y of [18.6, 21.9, 23.6]) q(y, y + 0.6, 3, 3.05, '#FFF3C4', '#8A6A00', 0.3); for (const y of [19.7, 23, 26]) g.line(X(y), Y(3), X(y), Y(2.93), BLUE, 0.6).circ(X(y), Y(2.92), 0.5, '#fff', BLUE, 0.25);
    // handrail, bed, supply panel, people
    q(E - 0.18, E - 0.1, 0.88, 0.94, '#7A5B3A', 'none', 0); q(17.8, 17.88, 0.88, 0.94, '#7A5B3A', 'none', 0); q(24.1, 26.2, 0.45, 0.65, '#fff', NAVY, 0.3); q(24.1, 26.1, 0.65, 0.8, '#E4EFFA', NAVY, 0.2); q(26.15, 26.25, 0.3, 1.15, '#C9D0D8', NAVY, 0.2); for (const y of [24.3, 25.95]) g.line(X(y), Y(0.45), X(y), Y(0.12), NAVY, 0.4).circ(X(y), Y(0.12), 0.9, '#fff', NAVY, 0.3);
    q(26.42, 26.5, 1.95, ST - 0.28, '#C9D0D8', NAVY, 0.2); q(26.32, 26.6, 1.25, 1.95, '#fff', NAVY, 0.3); [GREEN, BLUE, AMBER].forEach((c, i) => g.circ(X(26.39 + i * 0.07), Y(1.75), 0.5, c, 'none')); q(26.36, 26.56, 1.35, 1.55, '#D6EFE9', DEEP, 0.2);
    const man = (y, c) => { g.circ(X(y), Y(1.62), 2.2, c, 'none'); g.raw(`<path d="M${X(y) - 4} ${Y(0.76)} q0 -12 4 -12 q4 0 4 12 l-1.6 0 l-0.6 ${(0.76 * k).toFixed(1)} l-3.6 0 l-0.6 ${(-0.76 * k).toFixed(1)} Z" fill="${c}"/>`); }; man(19, '#B9C6D2'); man(22.9, '#A9D5CB');
    g.text('North corridor', X(19), Y(2.2), 2.8, { a: 'middle', b: 1 }).text('B-201, intensive care', X(23.2), Y(2.4), 2.8, { a: 'middle', b: 1 }).text('Courtyard', X(17.7) - 15, Y(1.6), 2.4, { a: 'middle', c: '#2F5D23', b: 1 });
    // heights
    const hd = (x, a, b, t) => { g.line(x, Y(a), x, Y(b), MUTED, 0.15); for (const z of [a, b]) g.line(x - 0.8, Y(z) + 0.8, x + 0.8, Y(z) - 0.8, MUTED, 0.3); g.text(t, x - 1, Y((a + b) / 2), 2.1, { a: 'middle', rot: -90, c: MUTED }); };
    const xr = X(27.15) + 7; hd(xr, 0, 3, '3.00 clear'); hd(xr, 3, 3.74, '0.74'); hd(xr, 3.74, ST - 0.06, '0.70'); hd(xr + 7, 0, ST, `storey ${ST.toFixed(2)}`); hd(X(E) - 7, 0, 0.9, '0.90'); for (const z of [0, ST]) g.text(`+${(ST + z).toFixed(2)}`, 14, Y(z) + 0.8, 2.6, { b: 1 }).line(26, Y(z), X(17.55), Y(z), MUTED, 0.15);
    const tag = (n, x, z, lx, lz) => { g.line(X(x), Y(z), X(lx), Y(lz), NAVY, 0.2).circ(X(lx), Y(lz), 2.2, NAVY, '#fff', 0.2).text(n, X(lx), Y(lz) + 0.9, 2.4, { a: 'middle', b: 1, c: '#fff' }); };
    [[1, 18.8, 3.7, 18.5, 4.95], [2, 19.82, 3.7, 19.3, 4.95], [3, 19.82, 3.4, 19.8, 4.95], [4, 19.94, 3.17, 20.25, 4.95], [5, 20.24, 3.62, 20.8, 4.95], [6, 25.05, 3.5, 25.05, 4.95], [7, 22.2, 3, 22.2, 4.95], [8, 23, 2.92, 23, 4.95], [9, 26.35, 1.9, 25.6, 2.2]].forEach(a => tag(...a));
    // list and layers
    const LX = 262; g.h('Parts', LX, 34).notes(LX, 40, ['1  Main supply duct', '2  Tray for power', '3  Tray for network, 22 cm below power', '4  Water pipes, below the power tray', '5  Oxygen, medical air and vacuum', '6  Air outlet of the room', '7  LED panel', '8  Sprinkler', '9  Arm from the ceiling at the bed: gas,', '    UPS sockets, network, nurse call'], 2.4, 4.4);
    const layers = (x, y, t, rows, rs) => { const R = rs + rows.reduce((s, r) => s + (r[2] ? r[1] / 1000 / r[2] : r[3] || 0), 0), mm = rows.reduce((s, r) => s + r[1], 0); g.h(t, x, y); g.table(x, y + 4, [['From outside to inside', 52], ['mm', 12], ['W/mK', 14], ['m²K/W', 16]], [...rows.map(r => [r[0], r[1], r[2] || '-', (r[2] ? r[1] / 1000 / r[2] : r[3] || 0).toFixed(2)]), ['Total, with the air films', mm, '', R.toFixed(2)]]); g.text(`U = 1 / ${R.toFixed(2)} = ${(1 / R).toFixed(2)} W/m²K`, x, y + 13 + rows.length * 3.6 + 2, 2.5, { b: 1, c: DEEP }); };
    layers(14, 192, 'Outside wall, 300 mm', [['Limestone', 30, 1.7], ['Air gap', 30, 0, 0.18], ['Mineral wool', 90, 0.035], ['Concrete block', 135, 0.5], ['Plaster', 15, 0.5]], 0.17);
    layers(118, 192, 'Roof', [['White gravel', 50, 2], ['XPS insulation', 120, 0.034], ['Waterproof layer, two sheets', 8, 0.2], ['Screed to falls, average', 70, 1.2], ['Concrete slab', 220, 2.3]], 0.14);
    g.h('Notes', 222, 192).notes(222, 198, ['The 0.74 m between ceiling and beam lets the main duct pass', 'below the beams, so the beams need no holes.', 'Order from the top: power, network, water. A leak', 'cannot drip on a cable.', 'Ceiling panels in the corridor open for repairs. The ceiling', 'in rooms for care is closed and can be washed.', 'Floor: vinyl without joints, turned up 10 cm at the walls.', 'Handrail on both sides of the corridor at 0.90 m.', 'Heat values are typical ones. Use the values of the maker.']);
  }
};
