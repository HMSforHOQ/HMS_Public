// The 3D model of what is inside the building: glass walls, and the ducts, pipes and cables that the sheets show. esbuild bundles this file with three.js into one page (see build-systems.js).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const D = window.HMS, $ = id => document.getElementById(id), GAP = 9, H = 3.2, ROOF = 3, embed = document.documentElement.classList.contains('embed');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, base = i => i * (D.STOREY + GAP);          // floors always stand apart, so that every floor can be seen
const X = x => x - D.W / 2, Z = y => D.D / 2 - y, V = ([x, y, z]) => new THREE.Vector3(X(x), z, Z(y)), css = c => '#' + c.toString(16).padStart(6, '0');
const VC = { 10: 0x4d7ff0, 20: 0xa865dd, 30: 0x1f9fc4, 70: 0xe0555a, 80: 0x00a88a, 40: 0xd48a1a, 50: 0x63a83c, 85: 0x00a88a, 60: 0x8268ee, 65: 0xd84f97, 90: 0x00a88a, 75: 0xe06a24 };
const LAYERS = { mechanical: { air: ['Air', 0x4c8dff], water: ['Water', 0x14b8d4], gas: ['Medical gas', 0x2dbd66] }, network: { fibre: ['Fibre', 0xf0a030], cable: ['Cables', 0x4d7ff0], smart: ['Smart devices', VC[75]] },
  architectural: { rooms: ['Rooms', 0x35c4a8], windows: ['Windows', 0x6db8ff], screens: ['Screens', 0xc98a45], furniture: ['Furniture', 0xd9c3a0], garden: ['Garden', 0x7cc04b], roof: ['Roof', 0xb7c6d4] },
  routes: { visitor: ['Visitors', 0x4d7ff0], patient: ['Patients in bed', 0xe0555a], staff: ['Staff', 0x2dbd66], clean: ['Clean goods', 0xa865dd], dirty: ['Used goods', 0xc98a45] },
  structural: { pads: ['Footings', 0xd48a1a], columns: ['Columns', 0x4d7ff0], beams: ['Beams', 0x00a88a], cores: ['Lift and stair walls', 0xa865dd] },
  electrical: { tray: ['Cable tray', 0x9d6ff0], light: ['Lights', 0xffd84d], ups: ['UPS', 0xe0555a], gen: ['Generator', 0xf0a030], normal: ['Normal supply', 0x4d7ff0] },
  fire: { zones: ['Compartments', 0x4c8dff], walls: ['Fire walls', 0xe0555a], water: ['Sprinklers and hoses', 0x7fd0ff], alarm: ['Detectors', 0xc77df0], out: ['Way out', 0x2dbd66] },
  civil: { ground: ['Site', 0x8a97a5], water: ['Water', 0x14b8d4], power: ['Electricity', 0x9d6ff0], oxygen: ['Oxygen', 0x2dbd66], sewer: ['Sewer', 0xb98050], rain: ['Rain water', 0x4d7ff0] } };
const STILL = ['architectural', 'structural'], WITH_ROOF = ['mechanical', 'architectural', 'structural'];      // nothing flows in these two; the roof belongs to these three

const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.5, 1300), controls = new OrbitControls(camera, renderer.domElement);
controls.maxPolarAngle = Math.PI / 2 - 0.03; controls.minDistance = 8; controls.maxDistance = 520; controls.enableDamping = true;
if (embed) { controls.enableZoom = false; renderer.domElement.style.touchAction = 'pan-y'; }                    // inside the website, scrolling must keep moving the page
const sky = new THREE.HemisphereLight(0xffffff, 0x8fa0b0, 2.2), sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-50, 85, 70); scene.add(sky, sun);

// ---------- The glass building ----------
const wall = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }), plate = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }), edge = new THREE.LineBasicMaterial({ transparent: true });
const box = (x0, y0, x1, y1, z0, z1) => { const g = new THREE.BoxGeometry(x1 - x0, z1 - z0, y1 - y0); g.translate(X((x0 + x1) / 2), (z0 + z1) / 2, Z((y0 + y1) / 2)); return g; };
const outline = l => new THREE.LineSegments(mergeGeometries(l.map(g => new THREE.EdgesGeometry(g))), edge);
const levels = [], rooms = [], picks = [];
D.floors.forEach((f, i) => {
  const g = new THREE.Group(); g.position.y = base(i); scene.add(g); levels.push(g);
  const w = f.walls.map(q => { const t = q.ext ? 0.15 : 0.08; return box(q.x0 - t, q.y0 - t, q.x1 + t, q.y1 + t, 0, H); }); g.add(new THREE.Mesh(mergeGeometries(w), wall), outline(w));
  for (const m of f.rooms) { const o = new THREE.Mesh(box(m.x0, m.y0, m.x1, m.y1, -0.12, 0), plate); o.userData = { room: m, floor: f.n }; g.add(o); rooms.push(o); }
});
{ const g = new THREE.Group(), c = D.courtyard, l = [[14, 0, D.W, c.y0], [14, c.y1, D.W, D.D], [14, c.y0, c.x0, c.y1], [c.x1, c.y0, D.W, c.y1]].map(q => box(...q, -0.12, 0)); g.position.y = base(ROOF); g.add(new THREE.Mesh(mergeGeometries(l), plate), outline([box(0, 0, D.W, D.D, -0.12, 0), box(c.x0, c.y0, c.x1, c.y1, -0.12, 0)])); scene.add(g); levels.push(g); }

// ---------- Ducts, pipes and cables ----------
// Every point knows its way from the source in metres. The shader shows a run only up to "reach" and moves light along it.
const flow = { reach: { value: 0 }, time: { value: 0 }, glow: { value: 0.6 } };
const lit = (o, moving) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.55, ...o }); m.onBeforeCompile = s => { Object.assign(s.uniforms, flow, moving ? {} : { glow: { value: 0 } }); s.vertexShader = 'attribute float along; varying float vAlong;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlong = along;'); s.fragmentShader = 'uniform float reach, time, glow; varying float vAlong;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', 'if (vAlong > reach) discard;').replace('#include <emissivemap_fragment>', 'float beat = fract((vAlong - time * 9.) / 18.); totalEmissiveRadiance += diffuseColor.rgb * (.28 + glow * smoothstep(.72, .97, beat) * (1. - smoothstep(.97, 1., beat)) + smoothstep(reach - 3., reach, vAlong));'); }; return m; };
const pipeMat = lit({ vertexColors: true }, true), dotMat = lit({}), flatMat = lit({ transparent: true, opacity: 0.45, depthWrite: false });
const layers = {}, store = (sys, layer, level) => { const k = `${sys}|${layer}|${level}`; return layers[k] = layers[k] || { sys, layer, level, geos: [], dots: [], info: null }; };
const size = p => p.slice(1).reduce((s, q, i) => s + V(q).distanceTo(V(p[i])), 0), EAST = new THREE.Vector3(1, 0, 0);
/** Adds a run through the points [x, y, z]. thick: radius, or [width, height] of a duct. a0: metres from the source at its start. */
function run(to, pts, thick, color, a0, info) {
  const c = new THREE.Color(color);
  for (let i = 1; i < pts.length; i++) {
    const a = V(pts[i - 1]), b = V(pts[i]), dir = b.clone().sub(a), len = dir.length(); if (len < 0.01) continue;
    const duct = Array.isArray(thick), up = Math.abs(dir.y) > 0.5 * len, r = duct ? thick[0] / 2 : thick * 0.8, l = len + r * 2;      // a little longer, so that corners close
    const g = duct ? new THREE.BoxGeometry(l, up ? thick[0] : thick[1], thick[0]) : new THREE.CylinderGeometry(thick, thick, l, 8).rotateZ(-Math.PI / 2), p = g.attributes.position, al = new Float32Array(p.count), co = new Float32Array(p.count * 3);
    for (let k = 0; k < p.count; k++) { al[k] = a0 + Math.min(len, Math.max(0, p.getX(k) + len / 2)); c.toArray(co, k * 3); }
    g.setAttribute('along', new THREE.BufferAttribute(al, 1)); g.setAttribute('color', new THREE.BufferAttribute(co, 3)); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(EAST, dir.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); g.userData.info = info; to.geos.push(g); a0 += len;
  }
  return a0;
}
/** A main that leaves the riser and goes around the corridor both ways, with arms. at(p) gives the metres from the source at the nearest point of it. */
function mains({ main, arms }, z, a0) {
  const lift = l => l.map(([x, y]) => [x, y, z]), runs = [{ pts: lift(main.slice(0, 2)), a: a0 }], loop = lift(main.slice(1)), start = a0 + size(runs[0].pts), half = size(loop) / 2; let s = 0;
  for (let i = 1; i < loop.length; i++) { const l = size([loop[i - 1], loop[i]]); if (s + l >= half) { const k = (half - s) / l, mid = loop[i].map((v, n) => loop[i - 1][n] + (v - loop[i - 1][n]) * k); runs.push({ pts: [...loop.slice(0, i), mid], a: start }, { pts: [...loop.slice(i).reverse(), mid], a: start }); break; } s += l; }
  const at = ([x, y]) => { let best = [1e9, 0]; for (const r of runs) { let a = r.a; for (let i = 1; i < r.pts.length; i++) { const [p, q] = [r.pts[i - 1], r.pts[i]], l = size([p, q]), t = l ? Math.min(1, Math.max(0, ((x - p[0]) * (q[0] - p[0]) + (y - p[1]) * (q[1] - p[1])) / l / l)) : 0, d = Math.hypot(p[0] + (q[0] - p[0]) * t - x, p[1] + (q[1] - p[1]) * t - y); if (d < best[0] - 0.01) best = [d, a + l * t]; a += l; } } return best[1] + best[0]; };
  for (const p of arms) runs.push({ pts: lift(p), a: at(p[0]) });
  return { runs, at };
}
const dot = (to, shape, p, color, along, info) => to.dots.push({ shape, p, color, along, info });
const row = (a, b) => `<dt>${a}</dt><dd>${b}</dd>`, card = (title, rows, sheet, floor) => ({ title, rows, sheet, floor }), one = v => (v / 1000).toFixed(1);
const plant = D.roofUnits.filter(u => !/head/.test(u[0])), AIR = LAYERS.mechanical.air[1], WATER = LAYERS.mechanical.water[1], GAS = LAYERS.mechanical.gas[1];

// Air: from the units on the roof to the riser, down, and around the corridor of every floor
{
  const to = store('mechanical', 'air', 'all'), top = base(ROOF), units = plant.filter(u => /AHU/.test(u[0])).map(u => ({ n: +u[0].slice(4), x: (u[1] + u[3]) / 2, y0: u[2] })).sort((a, b) => b.x - a.x), y = 19.7, z = top + 0.9;
  const trunk = [[units[0].x, units[0].y0, z], [units[0].x, y, z], [29.5, y, z], [29.5, 16.5, z]]; run(to, trunk, [1.1, 0.7], AIR, 0); units.slice(1).forEach(u => { const a = units[0].y0 - y + units[0].x - u.x; run(to, [[u.x, u.y0, z], [u.x, y, z]], [1.1, 0.7], AIR, a - (u.y0 - y)); });
  const zf = i => base(i) + 3.75, a = size(trunk), foot = i => a + z - zf(i); run(to, [[29.5, 16.5, z], [29.5, 16.5, zf(0)]], [1, 1], AIR, a); to.info = card('Air riser', row('From', 'Units on the roof') + row('To', 'Floors 1 to 3'), 'A-05');
  D.floors.forEach((f, i) => {
    const l = store('mechanical', 'air', f.n), m = mains(f.air, 3.75, foot(i)); l.info = card('Supply duct', row('Floor', f.n) + row('Air', one(f.supply) + ' m³/s'), `M-0${f.n}`, f.n); m.runs.forEach((r, k) => run(l, r.pts, k < 3 ? [0.9, 0.45] : [0.65, 0.4], AIR, r.a));
    for (const { room, q, outlets, grille } of f.mech) for (const o of outlets) { const e = run(l, [...o.pts.map(([x, y]) => [x, y, 3.75]), [o.x, o.y, 3.75], [o.x, o.y, 3.2]], [0.32, 0.26], AIR, m.at(o.pts[0])); dot(l, 'outlet', [o.x, o.y, 3.05], 0xdbe9ff, e, card(room, row('Part', 'Supply air outlet') + row('Air for the room', Math.round(q) + ' l/s') + row('Outlets', outlets.length), `M-0${f.n}`, f.n)); if (grille && o === outlets[outlets.length - 1]) dot(l, 'outlet', [...grille, 3.05], 0xb98050, e + 4, card(room, row('Part', 'Return or exhaust grille'), `M-0${f.n}`, f.n)); }
    for (const { room, q, outlets, grille } of f.mech) if (!outlets.length && grille) dot(l, 'outlet', [...grille, 3.05], 0xb98050, m.at(grille) + 4, card(room, row('Part', 'Exhaust grille') + row('Air taken out', Math.round(q) + ' l/s'), `M-0${f.n}`, f.n));
    // Water comes up the riser
    const w = store('mechanical', 'water', f.n), zw = 3.4, k = mains(f.water, zw, base(i) + zw); w.info = card('Water pipes', row('Floor', f.n) + row('Lines', 'Hot and cold, drain beside'), `M-0${f.n}`, f.n); k.runs.forEach(r => run(w, r.pts, 0.13, WATER, r.a));
    f.water.pipes.forEach((p, j) => { const [x, y] = p[p.length - 1], e = run(w, [...p.map(([a, b]) => [a, b, zw]), [x, y, 0.9]], 0.08, WATER, k.at(p[0])); dot(w, 'ball', [x, y, 0.9], 0x9be8f5, e, card(f.water.names[j], row('Part', 'Basin, sink or bathroom'), `M-0${f.n}`, f.n)); });
    // Medical gas: the sheets give the riser and the outlets. The way along the corridor is a sketch between them.
    const g = store('mechanical', 'gas', f.n), zg = 3.1, gm = mains({ main: [[29.2, 16.2], [29.2, 19.15], [21.7, 19.15], [21.7, 7.7], [62.35, 7.7], [62.35, 19.15], [29.2, 19.15]], arms: [] }, zg, base(i) + zg); g.info = card('Medical gas pipes', row('Floor', f.n) + row('Way', 'Sketch, see the sheet'), 'M-04', f.n); gm.runs.forEach(r => run(g, r.pts, 0.1, GAS, r.a));
    for (const { room, gas, box: b } of f.mech) for (const [x, y] of gas) { const s = b.x0 >= 62.9 ? [62.35, y] : [x, (b.y0 + b.y1) / 2 > 13.5 ? 19.15 : 7.7], e = run(g, [[...s, zg], [x, y, zg], [x, y, 1.5]], 0.07, GAS, gm.at(s)); dot(g, 'cone', [x, y, 1.4], 0x8ff0b4, e, card(room, row('Part', 'Medical gas outlets'), 'M-04', f.n)); }
  });
  for (const [k, x, y, z1, c, t] of [['water', 29.8, 16, base(2) + 3.4, WATER, 'Water riser'], ['gas', 29.2, 16.2, base(2) + 3.1, GAS, 'Medical gas riser']]) { const l = store('mechanical', k, 'all'); run(l, [[x, y, 0], [x, y, z1]], 0.16, c, 0); l.info = card(t, row('Way', 'Riser beside the bed lifts') + row('To', 'Floors 1 to 3'), k === 'gas' ? 'M-04' : 'M-01'); }
  for (const [name, x0, y0, x1, y1, h] of plant) dot(to, 'unit', [(x0 + x1) / 2, (y0 + y1) / 2, base(ROOF) + h / 2], 0xb7c6d4, 0, { ...card(name, D.work[name].map(([a, b]) => row(a, b)).join(''), 'A-05'), scale: [x1 - x0, h, y1 - y0] });
}
// Network: two fibre paths join the switches; cables go from each switch along the ceiling to the devices
{
  const sw = n => D.devices.find(v => v.type === 'switch' && v.floor === n), to = store('network', 'fibre', 'all'), start = [0], FIB = LAYERS.network.fibre[1], A = 0x00c9a7; to.info = card('Fibre between the floors', row('Path A', `Network rooms, ${D.fibre.a} m`) + row('Path B', `Corridor and riser, ${D.fibre.b.join(' and ')} m`), 'N-04');
  for (const n of [1, 2, 3]) { const s = sw(n), z = base(n - 1); if (n > 1) { const p = sw(n - 1), zp = base(n - 2); start.push(run(to, [[p.x, p.y, zp + 2.2], [p.x, p.y, zp + 3.9], [s.x, s.y, zp + 3.9], [s.x, s.y, z + 2.2]], 0.16, A, start[n - 2])); }
    const pts = [[s.x, s.y, z + 2.2], [s.x, s.y, z + 3.7], [s.x, 19, z + 3.7], [29.5, 19, z + 3.7], [29.5, 16.2, z + 3.7]]; run(to, pts, 0.13, FIB, start[n - 1]); if (n < 3) run(to, [[29.5, 16.2, z + 3.7], [29.5, 16.2, base(n) + 3.7]], 0.13, FIB, start[n - 1] + size(pts)); }
  for (const f of D.floors) {
    const s = sw(f.n), a = start[f.n - 1], list = D.devices.filter(v => v.floor === f.n);
    list.forEach((v, i) => {
      const smart = v.vlan === 75, l = store('network', smart ? 'smart' : 'cable', f.n), c = v.vlan ? VC[v.vlan] : 0xc9d6e2, up = v.type === 'ap' || v.type === 'smoke' ? 2.9 : v.type === 'camera' || v.type === 'siren' ? 2.5 : v.type === 'reader' ? 1.2 : v.room[0] === 'K' ? 2.2 : 1; l.info = card(smart ? 'Cables of the smart devices' : 'Network cables', row('Floor', f.n) + row('Switch', s.name), `N-0${f.n}`, f.n);
      let e = a; if (v.port) { const cy = (v.y > 13.5 ? 18.2 : 7.2) + i % 8 * 0.2, z = 3.3; e = run(l, v.room === s.room ? [[s.x, s.y, 2.2], [s.x, s.y, up], [v.x, v.y, up]] : [[s.x, s.y, 2.2], [s.x, s.y, z], [s.x, cy, z], [v.x, cy, z], [v.x, v.y, z], [v.x, v.y, up]], 0.1, c, a); }
      const wire = v.port ? row('Switch port', `${s.name} ${v.port}`) + row('Cable', v.cable + ' m') : v.vlan ? row('Link', 'Wireless') : '';
      dot(l, v.type === 'ap' ? 'disc' : 'device', [v.x, v.y, up], c, v.vlan && !v.port ? a + 60 : e, { ...card(v.name, (v.vlan ? row('VLAN', `${v.vlan} ${D.vlans[v.vlan][0]}`) + row('Address', v.fixed ? `192.168.${v.vlan}.${v.fixed}` : 'DHCP') : row('Type', v.type)) + wire, `N-0${f.n}`, f.n), name: v.name });
    });
  }
}
// ---------- The other systems: every position comes from the data of the sheets ----------
const block = (to, shape, x0, y0, x1, y1, z0, z1, color, along, info) => dot(to, shape, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], color, along, { ...info, scale: [Math.abs(x1 - x0), z1 - z0, Math.abs(y1 - y0)] });
const tint = (sys, layer) => LAYERS[sys][layer][1], m2 = m => ((m.x1 - m.x0) * (m.y1 - m.y0)).toFixed(1) + ' m²', KIND = { public: ['Public', 0x35c4a8], clinical: ['Clinics and tests', 0x5b8df0], ward: ['Wards', 0x7cc04b], critical: ['Critical care', 0xe86a6a], support: ['Support', 0x93a1b0], staff: ['Staff', 0xe8b23a], core: ['Stairs, lifts and shafts', 0x6f7f90], corridor: ['Corridor', 0xb9c4cf] };
const FURN = { bed: 'Bed', couch: 'Couch', ortable: 'Operating table', desk: 'Desk', table: 'Table', counter: 'Counter', bench: 'Bench', shelf: 'Shelf', cart: 'Cart', scanner: 'Scanner', chair: 'Chair', rack: 'Server rack', wc: 'Toilet', basin: 'Basin', mat: 'Mat' }, from = (x, y, i) => Math.hypot(x - 3.5, y) + i * 24;
D.floors.forEach((f, i) => {
  const n = f.n, st = (s, l) => store(s, l, n), A = `A-0${n}`;
  // Architectural
  for (const m of f.rooms) block(st('architectural', 'rooms'), 'flat', m.x0 + 0.1, m.y0 + 0.1, m.x1 - 0.1, m.y1 - 0.1, 0.02, 0.1, m.garden ? 0x7cc04b : KIND[m.kind][1], from((m.x0 + m.x1) / 2, (m.y0 + m.y1) / 2, i), card(m.name, row('Use', m.garden ? 'Garden' : KIND[m.kind][0]) + row('Area', m2(m)) + (m.beds ? row(m.or ? 'Tables' : 'Beds', m.beds) : ''), A, n));
  for (const w of f.windows) { const a = w.w / 2; block(st('architectural', 'windows'), 'flat', w.h ? w.x - a : w.x - 0.17, w.h ? w.y - 0.17 : w.y - a, w.h ? w.x + a : w.x + 0.17, w.h ? w.y + 0.17 : w.y + a, 0.9, 2.8, tint('architectural', 'windows'), from(w.x, w.y, i) + 6, w.pv ? card('Window with solar cells', row('Width', w.w.toFixed(2) + ' m') + row('Peak', D.sun.glass[2] + ' kW, both windows'), 'E-06', n) : card('Window', row('Width', w.w.toFixed(2) + ' m'), A, n)); }
  for (const s of f.screens) { const o = D.OUT, a = s.w / 2, x = s.x + (s.side === 'west' ? -o : o), south = s.side === 'south'; block(st('architectural', 'screens'), 'unit', south ? s.x - a : x - 0.06, south ? -o - 0.06 : s.y - a, south ? s.x + a : x + 0.06, south ? -o + 0.06 : s.y + a, s.z0, s.z1, tint('architectural', 'screens'), from(s.x, s.y, i) + 10, card('Window screen', row('Width', s.w.toFixed(2) + ' m') + (s.hatch ? row('Opens', 'For the fire service') : ''), 'A-07', n)); }
  for (const q of f.furniture) block(st('architectural', 'furniture'), 'unit', q.x, q.y, q.x + q.w, q.y + q.h, 0.1, q.z + 0.1, tint('architectural', 'furniture'), from(q.x, q.y, i) + 4, card(FURN[q.t] || 'Furniture', row('Room', q.room), A, n));
  // Ways of people and goods: walking height is shown a little above the floor
  f.ways.forEach(w => { const k = Object.keys(LAYERS.routes).indexOf(w.kind), c = tint('routes', w.kind), z = 0.3 + k * 0.04, info = card(w.name, row('Group', LAYERS.routes[w.kind][0]) + row('Length', w.metres.toFixed(0) + ' m'), `R-0${n}`, n), l = st('routes', w.kind), e = run(l, w.pts.map(([x, y]) => [x, y, z]), [0.32, 0.14], c, i * 12, info); dot(l, 'way', [...w.pts[w.pts.length - 1], z + 0.35], c, e, info); });
  // Structural: from the ground up
  for (const c of D.structure.columns) block(st('structural', 'columns'), 'unit', c.x - 0.25, c.y - 0.25, c.x + 0.25, c.y + 0.25, i ? 0 : -1.1, 3.8, tint('structural', 'columns'), 10 + i * 20, card('Column C1', row('Size', '0.50 x 0.50 m') + row('Load at its foot', Math.round(c.kn * (3 - i) / 3) + ' kN'), i ? 'S-02' : 'S-01', n));
  for (const [[x0, y0], [x1, y1], t] of D.structure.beams) { const b = t === 'B1' ? 0.2 : 0.15, h = x0 === x1; block(st('structural', 'beams'), 'unit', h ? x0 - b : x0, h ? y0 : y0 - b, h ? x1 + b : x1, h ? y1 : y1 + b, t === 'B1' ? 3.8 : 3.9, 4.5, t === 'B1' ? tint('structural', 'beams') : 0x7fd9c8, 18 + i * 20, card(t === 'B1' ? 'Main beam B1' : 'Beam B2', row('Size', t === 'B1' ? '0.40 x 0.70 m' : '0.30 x 0.60 m') + row('Carries', i < 2 ? `Floor ${n + 1}` : 'Roof'), 'S-02', n)); }
  for (const [x0, y0, x1, y1] of D.structure.cores) for (const q of [[x0, y0, x1, y0], [x0, y1, x1, y1], [x0, y0, x0, y1], [x1, y0, x1, y1]]) block(st('structural', 'cores'), 'flat', q[0] - 0.13, q[1] - 0.13, q[2] + 0.13, q[3] + 0.13, 0, 4.5, tint('structural', 'cores'), 12 + i * 20, card('Lift and stair wall W1', row('Thickness', '0.25 m') + row('Work', 'Carries the side forces'), 'S-02', n));
  if (!i) for (const p of D.structure.pads) block(st('structural', 'pads'), 'unit', p.x - p.w / 2, p.y - p.h / 2, p.x + p.w / 2, p.y + p.h / 2, -1.7, -1.7 + p.t, tint('structural', 'pads'), 0, card(`Footing ${p.tag}`, row('Size', `${p.w.toFixed(1)} x ${p.h.toFixed(1)} m`) + row('Depth', p.t.toFixed(2) + ' m') + row('Load', Math.round(p.kn) + ' kN') + row('Soil pressure', Math.round(p.kn / p.w / p.h) + ' kPa'), 'S-01', n));
  // Electrical: the riser feeds a tray round the corridor of every floor
  { const zt = 3.5, l = st('electrical', 'tray'), t = mains({ main: D.tray, arms: [D.trayEast] }, zt, base(i) + zt), E = `E-0${n}`, PC = { UPS: 'ups', GEN: 'gen', NORMAL: 'normal' }, SUP = { UPS: 'UPS and generator', GEN: 'Generator', NORMAL: 'Normal supply' }, info = card('Cable tray', row('Way', 'Above the corridor'), E, n);
    t.runs.forEach(r => run(l, r.pts, [0.5, 0.14], tint('electrical', 'tray'), r.a, info)); const [bx, by] = f.board; block(l, 'unit', bx - 0.7, by - 0.35, bx + 0.7, by + 0.35, 0.1, 2.1, 0xc9d6e2, base(i), card(n === 1 ? 'Main board MDB' : `Board DB-${n}`, row('Work', n === 1 ? 'Main distribution board' : 'Distribution board of the floor'), 'E-04', n));
    for (const o of f.electric) { const about = row('Room', o.room) + (o.circuit ? row('Circuit', 'C' + o.circuit) : ''); for (const p of o.lamps) dot(st('electrical', 'light'), 'lamp', [...p, 3.05], tint('electrical', 'light'), t.at(p), card('LED panel', about + row('Light level', o.lux + ' lx'), E, n)); for (const p of o.sockets) dot(st('electrical', PC[o.supply]), 'socket', [...p, 0.6], tint('electrical', PC[o.supply]), t.at(p) + 3, card('Double socket', about + row('Supply', SUP[o.supply]), E, n)); } }
  // Fire
  { const F = `F-0${n}`, r = (x, y) => Math.abs(x - 29.5) + Math.abs(y - 16) + base(i), side = ['West', 'East'];
    for (const [x0, y0, x1, y1, e] of f.fire.zones) block(st('fire', 'zones'), 'flat', x0, y0, x1, y1, 0.02, 0.1, e ? 0x4c8dff : 0x9aa8b8, Math.abs((x0 + x1) / 2 - 35) + base(i), card(`${side[e]} smoke compartment`, row('Area', Math.round(f.fire.area[e]) + ' m²') + row('Limit', f.fire.limit.area + ' m²'), F, n));
    for (const [list, t, c, name] of [[f.fire.amber, 0.12, 0xf0a030, 'Fire wall, 60 minutes'], [f.fire.red, 0.18, 0xe0555a, 'Fire wall, 120 minutes'], [f.fire.barrier, 0.22, 0xff7a1a, 'Smoke barrier, 60 minutes']]) for (const [[x0, y0], [x1, y1]] of list) block(st('fire', 'walls'), 'flat', x0 - t, y0 - t, x1 + t, y1 + t, 0, H, c, r(x0, y0), card(name, row('Work', /Smoke/.test(name) ? 'Parts the floor in two' : 'Keeps a fire inside'), F, n));
    for (const o of f.fire.rooms) { for (const [x, y] of o.heads) dot(st('fire', 'water'), 'ball', [x, y, 3], 0x7fd0ff, r(x, y), card('Sprinkler', row('Room', o.room) + row('Type', 'Quick response'), F, n)); for (const [x, y] of o.smoke) dot(st('fire', 'alarm'), 'detector', [x + 0.6, y + 0.6, 3.05], tint('fire', 'alarm'), r(x, y), card('Smoke detector', row('Room', o.room) + (o.gas ? row('Fire is put out by', 'Clean gas') : ''), F, n)); }
    for (const [x, y] of f.fire.cabinets) block(st('fire', 'water'), 'unit', x - 0.35, y - 0.35, x + 0.35, y + 0.35, 0.5, 1.6, 0xe0555a, r(x, y), card('Hose cabinet', row('Has', 'Hose reel and extinguisher') + row('Longest way to one', f.fire.cabinet.toFixed(1) + ' m'), F, n));
    if (n === 1) block(st('fire', 'alarm'), 'unit', 7.2, 8.8, 8.6, 9.2, 0.9, 1.9, 0xc9d6e2, r(7.9, 9), card('Fire alarm panel', row('Place', 'Seen from the main entrance'), F, n));
    const l = st('fire', 'out'), info = card('Longest way to an exit', row('Length', f.fire.exit.toFixed(1) + ' m') + row('Limit', f.fire.limit.exit + ' m'), F, n); run(l, f.fire.way.map(([x, y]) => [x, y, 0.4]), [0.4, 0.14], tint('fire', 'out'), base(i), info); for (const [x, y] of f.fire.signs) block(l, 'unit', x - 0.7, y - 0.12, x + 0.7, y + 0.12, 2.2, 2.8, tint('fire', 'out'), base(i) + f.fire.exit, card('Exit sign', row('Below it', 'Alarm button'), F, n)); }
});
{ // between the floors, and on the roof
  const top = base(ROOF), up = (sys, layer, x, y, z0, z1, thick, title, rows, sheet) => run(store(sys, layer, 'all'), [[x, y, z0], [x, y, z1]], thick, tint(sys, layer), z0, card(title, rows, sheet));
  up('routes', 'visitor', 25.1, 17.2, 0.3, base(2) + 0.3, 0.2, 'Visitor lift', row('To', 'Floors 1 to 3'), 'R-01'); up('routes', 'patient', 27.7, 17.2, 0.3, base(2) + 0.3, 0.2, 'Bed lift', row('To', 'Floors 1 to 3'), 'R-01'); up('electrical', 'tray', 29.5, 16, 0, base(2) + 3.5, 0.2, 'Power riser', row('To', 'Boards on 3 floors'), 'E-04');
  const g = D.garden, l = store('architectural', 'garden', 1), info = (t, r = '') => card(t, row('Place', 'Courtyard') + r, 'A-08', 1);
  for (const q of g.green) block(l, 'unit', ...q, 0, 0.25, 0x5f9f4a, from(42, 13, 0), info('Planting')); for (const q of g.raised) block(l, 'unit', ...q, 0, 0.7, 0x9a7448, from(42, 13, 0) + 2, info('Raised bed', row('For', 'Wheelchair users'))); for (const q of g.benches) block(l, 'unit', ...q, 0, 0.45, 0xc99a5f, from(42, 13, 0) + 2, info('Bench')); for (const [x, y, r] of g.trees) block(l, 'crown', x - r, y - r, x + r, y + r, 1.4, 1.4 + r * 2, 0x7cc04b, from(42, 13, 0) + 4, info('Tree'));
  const roof = store('architectural', 'roof', 'all'); for (const q of D.solar) block(roof, 'unit', ...q, top + 0.25, top + 0.4, 0x2f62c9, 84, card('Solar panels', row('Peak', D.sun.roof + ' kW on the roof'), 'E-05')); D.glassRoofs.forEach(([name, x0, y0, x1, y1, z0, z1], i) => block(roof, 'unit', x0, y0, x1, y1, z0, z1, 0x2f62c9, 70, card('Roof of glass with solar cells', row('Place', name) + row('Peak', D.sun.glass[i] + ' kW'), 'E-06'))); for (const [name, x0, y0, x1, y1, h] of D.roofUnits) block(roof, 'unit', x0, y0, x1, y1, top, top + h, 0xb7c6d4, 80, card(name, (D.work[name] || [['Work', 'Top of the shaft']]).map(([a, b]) => row(a, b)).join(''), 'A-05'));
}
{ // Civil: the plot around the building, metres from its corner
  const S = D.site, l = store('civil', 'ground', 1), c = (t, rows = '') => card(t, rows, 'C-01'), put = (shape, [x0, y0, x1, y1], z0, z1, color, along, info) => block(l, shape, x0 - S.bx, y0 - S.by, x1 - S.bx, y1 - S.by, z0, z1, color, along, info), far2 = (x, y) => Math.hypot(x - 63, y - 43) * 0.6;
  put('flat', [0, 0, ...S.plot], -0.3, -0.24, 0x6fae58, 0, c('Plot', row('Size', `${S.plot[0]} x ${S.plot[1]} m`))); put('flat', S.road, -0.2, -0.14, 0x8a97a5, 20, c('Public road')); for (const q of S.roads) put('flat', q, -0.2, -0.14, 0x8a97a5, 10, c('Fire road', row('Width', '7 m') + row('Way', 'Round the whole building'))); put('flat', S.parking, -0.2, -0.14, 0x8a97a5, 12, c('Visitor parking'));
  put('flat', S.ambulance, -0.13, -0.07, 0xe86a6a, 6, c('Ambulance bay')); put('flat', S.dropOff, -0.13, -0.07, 0x35c4a8, 6, c('Drop-off')); for (const [x0, y0, x1, y1, acc] of S.bayBoxes) put('unit', [x0 + 0.15, y0 + 0.15, x1 - 0.15, y1 - 0.15], -0.13, -0.05, acc ? 0x4c8dff : 0xc3ccd6, far2(x0, y0), c('Parking bay', row('For', acc ? 'Accessible parking' : x0 < 8 ? 'Staff' : 'Visitors')));
  const pv = card('Solar panels', row('Peak', D.sun.park + ' kW over the parking'), 'E-05'), { low, high, roofs } = D.canopy;      // two roofs over the parking, low in the south
  for (const [x0, y0, x1, y1] of roofs) { for (let i = 0; i < 2; i++) { const z = low + (high - low) * (i + 0.5) / 2 - 0.5; put('unit', [x0, y0 + i * 2.5 + 0.06, x1, y0 + i * 2.5 + 2.44], z, z + 0.08, 0x2f62c9, far2((x0 + x1) / 2, y0), pv); } for (let x = x0; x <= x1 + 0.1; x += 7.5) put('unit', [x - 0.1, y0 + 2.4, x + 0.1, y0 + 2.6], -0.2, (low + high) / 2 - 0.5, 0xb7c6d4, far2(x, y0), pv); }
  const PLANT = { Transformer: 0x9d6ff0, 'Water tank': 0x14b8d4, Oxygen: 0x2dbd66 }; for (const [t, more, ...q] of S.plant) put('unit', q, 0, 3, PLANT[t], far2(q[0], q[1]), c(t, row('With', more.replace('+ ', '')))); for (const [x, y] of S.trees) { put('crown', [x - 1.7, y - 1.7, x + 1.7, y + 1.7], 1, 4.4, 0x7cc04b, far2(x, y), c('Tree')); put('unit', [x - 0.15, y - 0.15, x + 0.15, y + 0.15], 0, 1.4, 0x9a7448, far2(x, y), c('Tree')); }
  const MORE = { water: row('From', 'Water tank, 90 m³'), power: row('From', 'Transformer and generators'), oxygen: row('From', 'Oxygen and gas plant'), sewer: row('Slope', '1:80') + row('To', 'Public road'), rain: row('Slope', '1:150') + row('To', 'Public road') };
  for (const p of S.pipes) run(store('civil', p.kind, 1), p.pts.map(([x, y]) => [x - S.bx, y - S.by, -1.2]), 0.35, tint('civil', p.kind), 20, c(LAYERS.civil[p.kind][0], MORE[p.kind])); for (const [x, y] of S.manholes) block(store('civil', 'sewer', 1), 'unit', x - S.bx - 0.7, y - S.by - 0.7, x - S.bx + 0.7, y - S.by + 0.7, -1.7, 0, 0xb98050, 40, c('Manhole', row('Line', 'Sewer')));
}
function label(name, size = 1) {
  const text = window.tr ? window.tr(name) : name;
  const c = document.createElement('canvas'), k = c.getContext('2d'), f = '600 44px Segoe UI, Arial'; k.font = f; const w = Math.ceil(k.measureText(text).width) + 36; c.width = w; c.height = 68; k.font = f; k.fillStyle = 'rgba(255,255,255,.94)'; k.beginPath(); k.roundRect(0, 0, w, 68, 16); k.fill(); k.fillStyle = '#091420'; k.textBaseline = 'middle'; k.fillText(text, 18, 36);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(w / 68 * 1.25 * size, 1.25 * size, 1); s.renderOrder = 10; return s;
}
const SHAPE = { outlet: () => new THREE.BoxGeometry(0.8, 0.16, 0.8), ball: () => new THREE.SphereGeometry(0.24, 12, 8), cone: () => new THREE.ConeGeometry(0.28, 0.6, 10), unit: () => new THREE.BoxGeometry(1, 1, 1), device: () => new THREE.BoxGeometry(1.1, 0.75, 0.75), flat: () => new THREE.BoxGeometry(1, 1, 1), crown: () => new THREE.SphereGeometry(0.5, 12, 8), way: () => new THREE.SphereGeometry(0.45, 12, 8), lamp: () => new THREE.BoxGeometry(0.6, 0.1, 0.6), socket: () => new THREE.BoxGeometry(0.4, 0.4, 0.4), detector: () => new THREE.CylinderGeometry(0.25, 0.25, 0.16, 12), disc: () => new THREE.CylinderGeometry(0.65, 0.65, 0.22, 20) };
const ends = {}, names = [];
for (const l of Object.values(layers)) {
  const g = l.group = new THREE.Group(), i = l.level === 'all' ? 0 : l.level - 1; g.position.y = l.level === 'all' ? 0 : base(i); scene.add(g);
  if (l.geos.length) { const geo = mergeGeometries(l.geos), o = new THREE.Mesh(geo, pipeMat); let tri = 0; o.userData = { info: l.info, parts: l.geos.map(q => [tri += q.index.count / 3, q.userData.info]) }; ends[l.sys] = Math.max(ends[l.sys] || 0, ...geo.attributes.along.array.filter((_, k) => k % 7 === 0)); g.add(o); picks.push(o); }
  for (const shape of new Set(l.dots.map(d => d.shape))) {
    const list = l.dots.filter(d => d.shape === shape), geo = SHAPE[shape](), o = new THREE.InstancedMesh(geo, shape === 'flat' ? flatMat : dotMat, list.length), q = new THREE.Quaternion(); geo.setAttribute('along', new THREE.InstancedBufferAttribute(new Float32Array(list.map(d => d.along)), 1));
    list.forEach((d, k) => { o.setMatrixAt(k, new THREE.Matrix4().compose(V(d.p), q, new THREE.Vector3(...(d.info.scale || [1, 1, 1])))); o.setColorAt(k, new THREE.Color(d.color)); ends[l.sys] = Math.max(ends[l.sys] || 0, d.along); if (d.info.name) { const s = label(d.info.name, 0.75); s.position.copy(V(d.p)).add(new THREE.Vector3(d.p[0] > 54 && d.p[1] > 9 && d.p[1] < 18 ? 2.2 : 0, 0.95, 0)); s.userData = { layer: l }; g.add(s); names.push(s); } });
    o.userData = { list }; if (shape === 'flat') o.renderOrder = -1; g.add(o); picks.push(o);
  }
}
const floorNames = D.floors.map((f, i) => { const s = label(f.name, 2.1); s.position.set(X(-5), base(i) + 1.6, Z(25)); scene.add(s); return s; }); { const s = label('Roof', 2.1); s.position.set(X(-5), base(ROOF) + 1.6, Z(25)); scene.add(s); floorNames.push(s); }

// ---------- State ----------
const asked = new URLSearchParams(location.search).get('system'), state = { system: asked in LAYERS ? asked : 'mechanical', floor: 0, off: new Set() }; let dirty = true, fly = null, began = null, opened = still, pick = null;
function show() {
  const site = state.system === 'civil', roof = WITH_ROOF.includes(state.system); if (site) state.floor = 0;
  levels.forEach((g, i) => { g.visible = site ? !i : i === ROOF ? !state.floor && roof : !state.floor || i + 1 === state.floor; }); floorNames.forEach((s, i) => { s.visible = !site && !state.floor && (i < ROOF || roof); }); $('floors').hidden = site;
  for (const l of Object.values(layers)) l.group.visible = l.sys === state.system && !state.off.has(l.layer) && (l.level === 'all' ? !state.floor : !state.floor || l.level === state.floor);
  names.forEach(s => { s.visible = !!state.floor; }); flow.glow.value = STILL.includes(state.system) ? 0 : flow.glow.on;
  document.querySelectorAll('[data-floor]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.floor === state.floor)); $('system').value = state.system;
  $('layers').replaceChildren(...Object.entries(LAYERS[state.system] || {}).map(([k, [t, c]]) => { const b = document.createElement('button'), i = document.createElement('i'); i.style.background = css(c); b.append(i, t); b.setAttribute('aria-pressed', !state.off.has(k)); b.onclick = () => { state.off.has(k) ? state.off.delete(k) : state.off.add(k); info(null); show(); [...$('layers').children].find(q => q.textContent === t).focus(); }; return b; })); $('layers').hidden = !LAYERS[state.system];
  dirty = true;
}
function play() { began = performance.now(); if (still) { flow.reach.value = 1e6; began = null; } dirty = true; }
function choose(system) { if (system === state.system || !(system in LAYERS)) return; state.system = system; info(null); show(); if (opened) play(); home(); }
function light() { const n = document.documentElement.dataset.theme === 'dark'; scene.background = new THREE.Color(n ? 0x0b1724 : 0xe9eff4); wall.color.set(n ? 0x8fc3ea : 0x47698a); plate.color.set(n ? 0x5f8bb0 : 0x7f9ab3); edge.color.set(n ? 0x8fb8d8 : 0x47698a); edge.opacity = n ? 0.3 : 0.38; plate.opacity = n ? 0.1 : 0.16; wall.userData.end = n ? 0.045 : 0.07; if (opened) wall.opacity = wall.userData.end; flow.glow.on = n ? 1.1 : 0.7; flow.glow.value = STILL.includes(state.system) ? 0 : flow.glow.on; flatMat.opacity = n ? 0.45 : 0.6; sky.intensity = n ? 1.7 : 2.2; dirty = true; }
addEventListener('themechange', light);
const far = () => Math.max(1, 1.5 / camera.aspect);
function look(p, t, now) { const to = { t: new THREE.Vector3(...t), p: new THREE.Vector3(...p).multiplyScalar(far()) }; to.p.add(to.t); if (still || now) { camera.position.copy(to.p); controls.target.copy(to.t); dirty = true; } else fly = { p0: camera.position.clone(), t0: controls.target.clone(), ...to, s: performance.now() }; }
const home = now => state.floor ? look([-12, 62, 58], [0, base(state.floor - 1) + 1, 1], now) : state.system === 'civil' ? look([-50, 104, 112], [1, 0, 11], now) : WITH_ROOF.includes(state.system) ? look([-60, 46, 90], [0, 19, 0], now) : look([-60, 47, 90], [camera.aspect < 1 ? -5 : 0, 14, 0], now);

// ---------- Click ----------
const mark = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x00c9a7, depthTest: false, transparent: true })); mark.renderOrder = 9; mark.visible = false; scene.add(mark);
function info(c, b, y) {
  pick = c; $('info').hidden = !c; mark.visible = !!(c && b); dirty = true; if (!c) return; if (b) { mark.geometry.dispose(); mark.geometry = new THREE.EdgesGeometry(b); mark.position.y = y; }
  const file = D.sheets[c.sheet]; $('body').innerHTML = `<h2>${c.title}</h2><dl>${c.floor && !/Floor<\/dt>/.test(c.rows) ? row('Floor', c.floor) : ''}${c.rows}</dl><a class="sheet" href="../${file}">Open sheet ${c.sheet}</a>`;
  $('body').querySelector('a').onclick = e => { if (embed && parent !== window) { e.preventDefault(); parent.postMessage({ sheet: c.sheet }, '*'); } };
}
const ray = new THREE.Raycaster(), at = new THREE.Vector2(), seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; }; let down = null; renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; const r = renderer.domElement.getBoundingClientRect(); at.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(at, camera);
  const hit = ray.intersectObjects(picks.filter(seen), false)[0];
  if (hit && hit.instanceId !== undefined) { const d = hit.object.userData.list[hit.instanceId], s = (d.info.scale || [0.9, 0.9, 0.9]).map(v => v / 2 + 0.25); return info(d.info, box(d.p[0] - s[0], d.p[1] - s[2], d.p[0] + s[0], d.p[1] + s[2], d.p[2] - s[1], d.p[2] + s[1]), hit.object.parent.position.y); }
  if (hit) return info((hit.object.userData.parts.find(p => hit.faceIndex < p[0]) || [])[1] || hit.object.userData.info);
  const q = ray.intersectObjects(rooms.filter(seen), false)[0]; if (!q) return info(null); const { room: m, floor } = q.object.userData, dv = D.devices.filter(v => v.floor === floor && v.room === m.id), f = D.floors[floor - 1], el = f.electric.find(o => o.id === m.id), h = f.fire.rooms.find(o => o.id === m.id);
  const ABOUT = { network: () => ['N', row('Devices', dv.length ? dv.map(v => v.name).join(', ') : 'None')], mechanical: () => ['M', m.q ? row('Air', `${Math.round(m.q)} l/s`) + row('Air changes', `${m.ach} per hour`) : row('Air', 'No duct')], electrical: () => ['E', el ? row("Light level", el.lux + " lx") + row("LED panels", el.lamps.length) + row("Double sockets", el.sockets.length) : ''], fire: () => ['F', h ? row('Sprinklers', h.gas ? 'Clean gas instead' : h.heads.length) + row('Smoke detectors', h.smoke.length) : ''], routes: () => ['R', ''], architectural: () => ['A', row('Area', m2(m))] };
  if (state.system === 'civil') return info(card('Hospital', row('Floors', 3) + row('Height', (3 * D.STOREY).toFixed(2) + ' m'), 'C-01')); const [letter, rows] = (ABOUT[state.system] || (() => ['', '']))();
  info(card(m.name, rows, letter ? `${letter}-0${floor}` : 'S-02', floor), box(m.x0 + 0.1, m.y0 + 0.1, m.x1 - 0.1, m.y1 - 0.1, 0, H), base(floor - 1));
});
document.querySelectorAll('[data-floor]').forEach(b => b.onclick = () => { state.floor = +b.dataset.floor; info(null); show(); home(); }); $('system').onchange = e => choose(e.target.value);
const zoom = f => { const t = controls.target.clone(), d = camera.position.clone().sub(t); fly = { p0: camera.position.clone(), t0: t, t, p: d.setLength(Math.min(500, Math.max(9, d.length() * f))).add(t), s: performance.now() }; };
$('in').onclick = () => zoom(0.7); $('out').onclick = () => zoom(1.4); $('home').onclick = () => home(); $('close').onclick = () => info(null); addEventListener('keydown', e => { if (e.key === 'Escape') info(null); });
addEventListener('message', e => { if (e.source === parent && e.data && typeof e.data.system === 'string') choose(e.data.system); });
function size2() { const r = $('stage').getBoundingClientRect(); if (!r.width) return; renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix(); dirty = true; } new ResizeObserver(size2).observe($('stage')); size2();
controls.addEventListener('change', () => { dirty = true; }); controls.addEventListener('start', () => { fly = null; });

// Names that would cover each other move up or down on the screen, or wait until you zoom in.
const spot = new THREE.Vector3();
function tidyNames() {
  const used = [], hgt = renderer.domElement.clientHeight, wid = renderer.domElement.clientWidth, k = hgt / 2 * camera.projectionMatrix.elements[5]; camera.updateMatrixWorld();
  for (const s of names) if (seen(s)) { s.getWorldPosition(spot).applyMatrix4(camera.matrixWorldInverse); const u = k / -spot.z, w = s.scale.x * u / 2 + 1, h = s.scale.y * u / 2 + 1; spot.applyMatrix4(camera.projectionMatrix); const x = (spot.x + 1) / 2 * wid, y = (1 - spot.y) / 2 * hgt, step = [0, 1, -1, 2, -2].find(n => !used.some(q => Math.abs(q[0] - x) < q[2] + w && Math.abs(q[1] - (y + n * h * 2)) < q[3] + h)); s.material.opacity = step === undefined ? 0 : 1; if (step !== undefined) { s.center.set(0.5, 0.5 + step * h / (h - 1)); used.push([x, y + step * h * 2, w, h]); } }
}
light(); wall.opacity = opened ? wall.userData.end : 0.6; show(); home(true); if (still) play();
// Works only while it can be seen. The first time, the walls turn to glass and the systems grow from their source.
let seenNow = false, last = 0; new IntersectionObserver(e => { const r = e[e.length - 1]; seenNow = r.isIntersecting; if (!opened && r.intersectionRatio > 0.35) { opened = true; play(); wall.userData.from = performance.now(); } dirty = true; }, { threshold: [0, 0.4] }).observe($('stage'));
renderer.setAnimationLoop(() => {
  if (!seenNow) return; const now = performance.now();
  if (fly) { const k = Math.min(1, (now - fly.s) / 800), e = 1 - (1 - k) ** 3; camera.position.lerpVectors(fly.p0, fly.p, e); controls.target.lerpVectors(fly.t0, fly.t, e); dirty = true; if (k === 1) fly = null; }
  if (wall.userData.from) { const k = Math.min(1, (now - wall.userData.from) / 1100); wall.opacity = 0.6 + (wall.userData.end - 0.6) * k; if (k === 1) wall.userData.from = 0; dirty = true; }
  if (began !== null) { const k = Math.min(1, Math.max(0, now - began - 350) / 3200); flow.reach.value = k * k * (3 - 2 * k) * ((ends[state.system] || 0) + 4); if (k === 1) { flow.reach.value = 1e6; began = null; } dirty = true; }
  controls.update(); if (!still && !STILL.includes(state.system) && now - last > 32) dirty = true;                          // the moving light: 30 pictures a second are enough
  if (dirty) { flow.time.value = still ? 0 : now / 1000 % 3600; tidyNames(); renderer.render(scene, camera); dirty = false; last = now; }
});
window.hmsSystems = { state, layers, info, choose, picks, camera, ends };
