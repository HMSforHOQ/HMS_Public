// The interactive 3D model of the hospital. esbuild bundles this file with three.js into one HTML page (see build3d.js).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const D = window.HMS, $ = id => document.getElementById(id), H = 3.2;
const COLOR = { public: 0xbfe9e0, clinical: 0xc4d8fa, ward: 0xd3eab8, critical: 0xf6c1c1, support: 0xd3d8de, staff: 0xfbe2ab, core: 0xb4bcc6, corridor: 0xf3f5f7 };
const VC = { 10: 0x2559c7, 20: 0x8a3fc0, 30: 0x0f7fa0, 70: 0xc9353a, 80: 0x007a66, 40: 0xa86400, 50: 0x3d7a1f, 85: 0x007a66, 60: 0x5b3fd0, 65: 0xb02a72, 90: 0x007a66 };
const css = c => '#' + c.toString(16).padStart(6, '0');

const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xdfe8ef); scene.fog = new THREE.Fog(0xdfe8ef, 160, 330);
const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 600), controls = new OrbitControls(camera, renderer.domElement);
controls.maxPolarAngle = Math.PI / 2 - 0.03; controls.minDistance = 8; controls.maxDistance = 220; controls.enableDamping = true;
scene.add(new THREE.HemisphereLight(0xffffff, 0x9fb0a0, 1.7));
const sun = new THREE.DirectionalLight(0xfff4e0, 2.2); sun.position.set(-50, 85, 70); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 60, bottom: -60, near: 10, far: 220 }); scene.add(sun);

// Plan metres to the scene: x to the east, z to the south, building centred on the origin.
const X = x => x - D.W / 2, Z = y => D.D / 2 - y;
const box = (x0, y0, x1, y1, z0, z1) => { const g = new THREE.BoxGeometry(x1 - x0, z1 - z0, y1 - y0); g.translate(X((x0 + x1) / 2), (z0 + z1) / 2, Z((y0 + y1) / 2)); return g; };
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
const mesh = (geos, m, shadow = true) => { const o = new THREE.Mesh(mergeGeometries(geos), m); o.castShadow = shadow; o.receiveShadow = true; return o; };
const M = { wall: mat(0xffffff), ext: mat(0xe8ecef), glass: mat(0x8fc3ea, { transparent: true, opacity: 0.45, roughness: 0.1 }), door: mat(0x9a7448), bed: mat(0xffffff), pillow: mat(0x7fd8c8), wood: mat(0xb98d5a), metal: mat(0x7a8794, { metalness: 0.3 }), chair: mat(0x1f8f7d), rack: mat(0x1a2430), slab: mat(0xc3cad1), shade: mat(0x091420), wc: mat(0xf9fbfc), leaf: mat(0x6fae58), trunk: mat(0x7a5b3a) };
const PART = { bed: M.bed, couch: M.bed, ortable: M.pillow, desk: M.wood, table: M.wood, counter: M.wood, bench: M.metal, shelf: M.metal, cart: M.metal, scanner: M.wc, chair: M.chair, rack: M.rack, wc: M.wc, basin: M.wc, mat: M.chair };
const roomMeshes = [], floors = [];

function label(text, color = '#091420', size = 1) {
  const c = document.createElement('canvas'), k = c.getContext('2d'), f = '600 44px Segoe UI, Arial'; k.font = f; const w = Math.ceil(k.measureText(text).width) + 36; c.width = w; c.height = 68;
  k.font = f; k.fillStyle = 'rgba(255,255,255,.93)'; k.beginPath(); k.roundRect(0, 0, w, 68, 16); k.fill(); k.fillStyle = color; k.textBaseline = 'middle'; k.fillText(text, 18, 36);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(w / 68 * 1.25 * size, 1.25 * size, 1); s.renderOrder = 10; return s;
}
D.floors.forEach((f, i) => {
  const g = new THREE.Group(), net = new THREE.Group(), names = new THREE.Group(), base = i * D.STOREY; g.userData.base = base; g.add(net, names); floors.push({ g, net, names, f }); scene.add(g); g.position.y = base;
  const parts = {}; const put = (m, geo) => (parts[m.uuid] = parts[m.uuid] || { m, l: [] }).l.push(geo);
  const c = D.courtyard;
  for (const q of [[0, 0, D.W, c.y0], [0, c.y1, D.W, D.D], [0, c.y0, c.x0, c.y1], [c.x1, c.y0, D.W, c.y1]]) put(M.slab, box(...q, -0.3, 0));
  for (const m of f.rooms) {
    const o = new THREE.Mesh(box(m.x0 + 0.02, m.y0 + 0.02, m.x1 - 0.02, m.y1 - 0.02, 0, 0.04), mat(m.garden ? 0x9fcb88 : COLOR[m.kind])); o.receiveShadow = true; o.userData = { room: m, floor: f.n }; roomMeshes.push(o); g.add(o);
    for (const q of m.furniture) { put(PART[q.t], box(q.x, q.y, q.x + q.w, q.y + q.h, ['table', 'desk', 'counter'].includes(q.t) ? q.z - 0.12 : 0.04, q.z)); if (['table', 'desk', 'counter'].includes(q.t)) put(PART[q.t], box(q.x + 0.08, q.y + 0.08, q.x + q.w - 0.08, q.y + q.h - 0.08, 0.04, q.z - 0.1)); if (q.t === 'bed') put(M.pillow, q.w > q.h ? box(q.x + q.w - 0.5, q.y + 0.15, q.x + q.w - 0.1, q.y + q.h - 0.15, q.z, q.z + 0.12) : box(q.x + 0.15, m.y0 < 14 ? q.y + 0.1 : q.y + q.h - 0.5, q.x + q.w - 0.15, m.y0 < 14 ? q.y + 0.5 : q.y + q.h - 0.1, q.z, q.z + 0.12)); }
    if (m.bathroom) { const b = m.bathroom, t = 0.05; if (b.door[0] === b.x0 || b.door[0] === b.x1) { put(M.wall, box(b.door[0] - t, b.y0, b.door[0] + t, b.door[1] - 0.4, 0, H)); put(M.wall, box(b.door[0] - t, b.door[1] + 0.4, b.door[0] + t, b.y1, 0, H)); put(M.wall, box(b.x0, b.y1 - t, b.x1, b.y1 + t, 0, H)); } else { put(M.wall, box(b.x1 - t, b.y0, b.x1 + t, b.y1, 0, H)); put(M.wall, box(b.x0, b.y0 - t, b.door[0] - 0.4, b.y0 + t, 0, H)); put(M.wall, box(b.door[0] + 0.4, b.y0 - t, b.x1, b.y0 + t, 0, H)); } }
    if (m.stairs) { const n = 12, len = 3.6, y = (m.y0 + m.y1) / 2, x = m.x0 + 1.6; for (let s = 0; s < n; s++) { put(M.metal, box(x + s * len / n, m.y0 + 0.15, x + (s + 1) * len / n, y - 0.05, s * 2 / n, (s + 1) * 2 / n)); put(M.metal, box(x + s * len / n, y + 0.05, x + (s + 1) * len / n, m.y1 - 0.15, 4 - (s + 1) * 2 / n - 0.2, 4 - s * 2 / n - 0.17)); } put(M.metal, box(x + len, m.y0 + 0.15, Math.min(x + len + 1.1, m.x1 - 0.15), m.y1 - 0.15, 1.85, 2)); }
    if (m.lifts) for (const x of m.lifts) put(M.metal, box(x - 1, m.y0 + 0.3, x + 1, m.y1 - 0.4, 0.05, 2.4));
    if (m.kind !== 'corridor' && !/Riser/.test(m.name)) { const s = label(m.name, '#091420', 0.95); s.position.set(X((m.x0 + m.x1) / 2), H + 0.9, Z((m.y0 + m.y1) / 2)); names.add(s); }
  }
  // Walls, with the windows cut out: below the sill, above the head, and glass between.
  for (const w of f.walls) {
    const h = w.y0 === w.y1, t = w.ext ? 0.15 : 0.1, a = h ? w.x0 : w.y0, b = h ? w.x1 : w.y1, k = h ? w.y0 : w.x0, m = w.ext ? M.ext : M.wall, court = h && (k === 9.3 || k === 17.7);
    const wins = f.windows.filter(q => q.h === h && Math.abs((h ? q.y : q.x) - k) < 0.01 && (h ? q.x : q.y) > a && (h ? q.x : q.y) < b).map(q => [(h ? q.x : q.y) - q.w / 2, (h ? q.x : q.y) + q.w / 2]).sort((p, q) => p[0] - q[0]);
    const seg = (p, q, z0, z1, mm, tt = t) => { if (q - p > 0.01) put(mm, h ? box(p, k - tt, q, k + tt, z0, z1) : box(k - tt, p, k + tt, q, z0, z1)); };
    let p = a; const top = w.ext ? 3.7 : H; for (const [u, v] of wins) { const s = court ? 0.15 : 0.9, e = court ? 3 : 2.8; seg(p, u, 0, top, m); seg(u, v, 0, s, m); seg(u, v, e, top, m); seg(u, v, s, e, M.glass, 0.03); if (w.ext && h && k === 0) put(M.shade, box(u - 0.2, -0.75, v + 0.2, -0.15, 2.85, 2.95)); p = v; } seg(p, b, 0, top, m);
  }
  for (const m of f.rooms) for (const [x, y, w] of m.doors) { const h = y === m.y0 || y === m.y1, ext = h ? y === 0 || y === D.D : x === 0 || x === D.W; put(ext ? M.ext : M.wall, h ? box(x - w / 2, y - 0.1, x + w / 2, y + 0.1, 2.3, ext ? 3.7 : H) : box(x - 0.1, y - w / 2, x + 0.1, y + w / 2, 2.3, ext ? 3.7 : H)); if (!m.lifts && !(f.n === 1 && y === 0)) { const s = h ? (y === m.y0 ? 1 : -1) : (x === m.x0 ? 1 : -1); put(M.door, h ? box(x - w / 2, Math.min(y, y + s * Math.min(w, 1)), x - w / 2 + 0.05, Math.max(y, y + s * Math.min(w, 1)), 0.05, 2.2) : box(Math.min(x, x + s * Math.min(w, 1)), y - w / 2, Math.max(x, x + s * Math.min(w, 1)), y - w / 2 + 0.05, 0.05, 2.2)); } }
  for (const k in parts) g.add(mesh(parts[k].l, parts[k].m, parts[k].m !== M.glass));

  const lines = {}; const dev = {};
  for (const v of D.devices.filter(q => q.floor === f.n)) {
    const col = v.vlan ? VC[v.vlan] : 0x091420, up = v.type === 'ap' ? 2.9 : v.room[0] === 'K' ? 2.2 : 1.05, o = new THREE.Mesh(v.type === 'ap' ? new THREE.CylinderGeometry(0.42, 0.42, 0.16, 20) : new THREE.BoxGeometry(0.75, 0.5, 0.5), mat(col, { emissive: col, emissiveIntensity: 0.35 })); o.position.set(X(v.x), up, Z(v.y)); o.userData = { device: v, floor: f.n }; net.add(o); dev[v.name] = o;
    const s = label(v.name, css(col), 0.8); s.position.set(X(v.x) + (v.room[0] === 'K' ? 1.8 : 0), up + (v.room[0] === 'K' ? 0 : 0.95), Z(v.y)); net.add(s);
  }
  const sw = D.devices.find(q => q.floor === f.n && q.type === 'switch');
  D.devices.filter(q => q.floor === f.n && q.port).forEach((v, n) => { const cy = (v.y > 13.5 ? 18.2 : 7.2) + n % 8 * 0.2, up = dev[v.name].position.y, top = 3.05; const pts = v.room === sw.room ? [[v.x, v.y, up], [sw.x, sw.y, up]] : [[v.x, v.y, up], [v.x, v.y, top], [v.x, cy, top], [sw.x, cy, top], [sw.x, sw.y, top], [sw.x, sw.y, 2.2]]; const a = lines[v.vlan] = lines[v.vlan] || []; for (let q = 1; q < pts.length; q++) a.push(...[pts[q - 1], pts[q]].map(([x, y, z]) => new THREE.Vector3(X(x), z, Z(y)))); });
  for (const k in lines) net.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lines[k]), new THREE.LineBasicMaterial({ color: VC[k] })));
});

// Roof and site
const roof = new THREE.Group(); { const c = D.courtyard, l = []; for (const q of [[14, 0, D.W, c.y0], [14, c.y1, D.W, D.D], [14, c.y0, c.x0, c.y1], [c.x1, c.y0, D.W, c.y1], [0, 0, 14, 6.7], [0, 20.3, 14, D.D]]) l.push(box(...q, -0.3, 0)); for (const q of [[0, 0, D.W, 0.25], [0, D.D - 0.25, D.W, D.D], [0, 0, 0.25, D.D], [D.W - 0.25, 0, D.W, D.D]]) l.push(box(...q, 0, 0.9)); roof.add(mesh(l, M.slab)); roof.add(mesh([box(56, 21, 61, 25, 0, 1.8), box(47, 21, 52, 25, 0, 1.8), box(38, 21, 43, 25, 0, 1.8), box(23.6, 14.7, 30, 17.7, 0, 2.6)], M.metal)); const p = []; for (let x = 36; x < 60; x += 2.6) for (const y of [1.2, 4]) p.push(box(x, y, x + 2.3, y + 1.8, 0.25, 0.35)); roof.add(mesh(p, mat(0x17345c, { roughness: 0.25 }))); roof.userData.base = 12; } scene.add(roof);
{ const ox = -28, oy = -30, r = (a, b, c, d, z0, z1, m) => scene.add(mesh([box(a + ox, b + oy, c + ox, d + oy, z0, z1)], m, false)); r(-60, -60, 190, 140, -0.9, -0.62, mat(0xa9c795)); const road = mat(0x8b939c), ln = mat(0xffffff);
  for (const q of [[-60, -9, 190, -1.5], [8, -1.5, 15, 68], [105, -1.5, 112, 68], [15, 18, 105, 25], [15, 61, 105, 68], [15, 1.5, 105, 18]]) r(...q, -0.62, -0.5, road); r(26, 25, 100, 59, -0.62, -0.31, mat(0xd9dee3)); r(75, 25, 86, 30, -0.31, -0.28, mat(0xe5686c)); r(27, 25, 37, 30, -0.31, -0.28, mat(0x4fd1b8));
  const l = [], cars = [[], [], []]; for (let i = 0; i <= 30; i++) for (const y of [1.6, 12.9]) { l.push(box(19 + i * 2.5 + ox, y + oy, 19.1 + i * 2.5 + ox, y + 5 + oy, -0.5, -0.47)); if (i < 30 && (i * 7 + y * 10 | 0) % 5 < 2) cars[(i + (y | 0)) % 3].push(box(19.5 + i * 2.5 + ox, y + 0.4 + oy, 21.2 + i * 2.5 + ox, y + 4.6 + oy, -0.2, 0.55), box(19.65 + i * 2.5 + ox, y + 1.4 + oy, 21.05 + i * 2.5 + ox, y + 3.6 + oy, 0.55, 1.05)); } scene.add(mesh(l, ln, false)); [0xe9edf0, 0x33597d, 0x5a646e].forEach((c, i) => scene.add(mesh(cars[i], mat(c, { roughness: 0.4 }))));
  scene.add(mesh([box(50.6, -4.6, 52.8, -0.6, 0.1, 2.3)], mat(0xffffff)), mesh([box(50.55, -4.7, 52.85, -0.55, 1.2, 1.45)], mat(0xd6383d))); r(116, 33, 125, 40, -0.62, 2.4, M.metal); r(116, 43, 125, 50, -0.62, 2.8, mat(0x9ccfe0)); r(116, 53, 125, 58, -0.62, 3.2, M.wc);
  scene.add(mesh([box(0.5, -2.6, 6.5, 0, 3, 3.3)], mat(0x00c9a7)), mesh([box(48, -5, 57, 0, 3.3, 3.6)], mat(0xd6383d)), mesh([box(0.7, -2.5, 0.95, -2.25, -0.3, 3), box(6.05, -2.5, 6.3, -2.25, -0.3, 3), box(48.2, -4.8, 48.5, -4.5, -0.3, 3.3), box(56.5, -4.8, 56.8, -4.5, -0.3, 3.3)], M.metal));
  r(28 + 30.1, 30 + 9.4, 28 + 53.9, 30 + 17.6, -0.31, 0.02, mat(0x9fcb88));
  const tr = [], lf = []; for (const [x, y, s] of [...[20, 32, 44, 56, 68, 80, 92, 104].map(x => [x, 71, 1]), [21, 34, 1], [21, 42, 1], [21, 50, 1], [21, 57, 1], [116, 8, 1], [121, 14, 1], [116, 20, 1], [121, 26, 1], [4, 22, 1], [4, 14, 1], [61.5, 43.5, 0.75], [67, 42.4, 0.65], [74, 44.6, 0.75], [78.8, 42.6, 0.65]]) { const t = new THREE.CylinderGeometry(0.18 * s, 0.25 * s, 2.6 * s, 7); t.translate(X(x + ox), 0.8 * s, Z(y + oy)); tr.push(t); const c = new THREE.IcosahedronGeometry(1.9 * s, 1); c.translate(X(x + ox), 3.3 * s, Z(y + oy)); lf.push(c); } scene.add(mesh(tr, M.trunk), mesh(lf, mat(0x6fae58, { flatShading: true }))); }

// ---------- state ----------
const state = { floor: 0, net: false, names: true, spread: false }; let route = null, pick = null;
const yOf = i => i * D.STOREY + (state.spread && !state.floor ? i * 9 : 0);
function show() {
  floors.forEach(({ g, net, names }, i) => { g.visible = !state.floor || i + 1 === state.floor || !!(route && route.floors.has(i + 1)); g.position.y = yOf(i); net.visible = state.net; const open = state.floor || state.spread; names.visible = state.names && !state.net && !route && !!open && (state.floor ? i + 1 === state.floor : true); });
  roof.visible = !state.floor && !state.spread && !route; roof.position.y = 12;
  document.querySelectorAll('[data-floor]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.floor === state.floor)); for (const k of ['net', 'names', 'spread']) $(k).setAttribute('aria-pressed', state[k]);
  $('spread').disabled = !!state.floor; $('names').disabled = state.net || !!route || (!state.floor && !state.spread); $('legend').innerHTML = state.net ? Object.entries(D.vlans).filter(([, v]) => !state.floor || v[1] === state.floor).map(([k, v]) => `<li><i style="background:${css(VC[k])}"></i>VLAN ${k} ${v[0]}</li>`).join('') : Object.entries({ public: 'Public', clinical: 'Clinics and tests', ward: 'Patient rooms', critical: 'Emergency, ICU, operating', support: 'Stores and services', staff: 'Staff', core: 'Lifts, stairs, toilets' }).map(([k, v]) => `<li><i style="background:${css(COLOR[k])}"></i>${v}</li>`).join('');
  if (route) drawRoute(); if (pick) mark(pick); dirty = true;
}
let dirty = true, fly = null; const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const far = () => Math.max(1, 1.75 / camera.aspect);                               // a narrow window needs more distance
function look(px, py, pz, tx, ty, tz) { const to = { p: new THREE.Vector3(px, py, pz), t: new THREE.Vector3(tx, ty, tz) }; to.p.sub(to.t).multiplyScalar(far()).add(to.t); if (still) { camera.position.copy(to.p); controls.target.copy(to.t); dirty = true; } else fly = { p0: camera.position.clone(), t0: controls.target.clone(), ...to, s: performance.now() }; }
const home = () => state.floor ? look(-14, 52, 46, 0, (state.floor - 1) * 4, 2) : state.spread ? look(-52, 52, 78, 0, 14, 0) : look(-48, 36, 66, 0, 4, 2);

// ---------- picking ----------
const outline = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x007a66 })); const glow = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0x00c9a7, transparent: true, opacity: 0.35, depthWrite: false })); scene.add(outline, glow); outline.visible = glow.visible = false;
function mark(o) { const d = o.userData, b = d.room ? box(d.room.x0 + 0.1, d.room.y0 + 0.1, d.room.x1 - 0.1, d.room.y1 - 0.1, 0.05, H) : box(d.device.x - 0.7, d.device.y - 0.6, d.device.x + 0.7, d.device.y + 0.6, o.position.y - 0.5, o.position.y + 0.5); glow.geometry.dispose(); outline.geometry.dispose(); glow.geometry = b; outline.geometry = new THREE.EdgesGeometry(b); glow.position.y = outline.position.y = floors[d.floor - 1].g.position.y; glow.visible = outline.visible = floors[d.floor - 1].g.visible; }
const row = (a, b) => `<dt>${a}</dt><dd>${b}</dd>`, KIND = { public: 'Public', clinical: 'Clinics and tests', ward: 'Patient room', critical: 'Emergency, ICU, operating', support: 'Stores and services', staff: 'Staff', core: 'Lifts, stairs, toilets', corridor: 'Corridor' };
function info(o) {
  pick = o; if (!o) { glow.visible = outline.visible = false; $('info').hidden = true; dirty = true; return; } mark(o); const d = o.userData; let h;
  if (d.device) { const v = d.device; h = `<h2>${v.name}</h2><dl>${row('Floor', v.floor)}${v.vlan ? row('VLAN', `${v.vlan} ${D.vlans[v.vlan][0]}`) + row('Address', v.fixed ? `192.168.${v.vlan}.${v.fixed}` : `DHCP, 192.168.${v.vlan}.0/24`) + row('Switch port', v.port ? `S${v.floor} ${v.port}` : 'Wireless') : row('Type', v.type)}${v.cable ? row('Cable', v.cable + ' m') : ''}</dl>`; }
  else { const m = d.room, dv = D.devices.filter(v => v.room === m.id && v.floor === d.floor); h = `<h2>${m.name}</h2><dl>${row('Floor', d.floor)}${row('Use', m.db ? { General: 'General room', Private: 'Private room', ICU: 'Intensive care', Ward: 'Ward', Operation: 'Operating room' }[m.db] : KIND[m.kind])}${row('Area', ((m.x1 - m.x0) * (m.y1 - m.y0)).toFixed(1) + ' m²')}${row('Size', `${(m.x1 - m.x0).toFixed(2)} x ${(m.y1 - m.y0).toFixed(2)} m`)}${m.beds ? row('Beds', m.beds) : ''}${dv.length ? row('Network', dv.map(v => v.name).join(', ')) : ''}</dl>`; }
  $('body').innerHTML = h; $('info').hidden = false; dirty = true;
}
const ray = new THREE.Raycaster(), at = new THREE.Vector2(); let down = null;
renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; const r = renderer.domElement.getBoundingClientRect(); at.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(at, camera); const seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; }; if (roof.visible) { const hit = ray.intersectObjects([roof], true)[0]; if (hit) return info(null); }
  const devs = state.net ? floors.flatMap(f => f.net.children.filter(o => o.userData.device)) : []; const hit = ray.intersectObjects(devs.filter(seen), false)[0] || ray.intersectObjects(roomMeshes.filter(seen), false)[0]; info(hit ? hit.object : null); });

// ---------- shortest way, Dijkstra on the same map as the program ----------
function shortest(a, b) { const dist = { [a]: 0 }, prev = {}, done = new Set(); for (;;) { let u = null; for (const k in dist) if (!done.has(k) && (u === null || dist[k] < dist[u])) u = k; if (u === null || u === b) break; done.add(u); for (const [p, q, m] of D.map) for (const [s, t] of [[p, q], [q, p]]) if (s === u && (dist[t] === undefined || dist[u] + m < dist[t])) { dist[t] = dist[u] + m; prev[t] = u; } } const path = [b]; while (path[0] !== a) path.unshift(prev[path[0]]); return { path, metres: dist[b] }; }
let line = null, ends = [];
function drawRoute() { for (const o of [line, ...ends]) if (o) { scene.remove(o); o.geometry?.dispose(); } ends = []; const pts = []; route.path.forEach((p, i) => { const [f, x, y] = D.places[p], z = floors[f - 1].g.position.y + 0.55; if (i) { const q = route.path[i - 1], v = D.via[q + '|' + p] || (D.via[p + '|' + q] || []).slice().reverse(); if (D.places[q][0] === f) for (const [a, b] of v) pts.push(new THREE.Vector3(X(a), z, Z(b))); } pts.push(new THREE.Vector3(X(x), z, Z(y))); }); const c = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) if (pts[i].distanceTo(pts[i - 1]) > 0.01) c.add(new THREE.LineCurve3(pts[i - 1], pts[i])); const l = []; for (const k of c.curves) l.push(new THREE.TubeGeometry(k, 1, 0.24, 8)); for (const p of pts) { const s = new THREE.SphereGeometry(0.3, 10, 8); s.translate(p.x, p.y, p.z); l.push(s.toNonIndexed()); } line = new THREE.Mesh(mergeGeometries(l.map(q => q.index ? q.toNonIndexed() : q)), new THREE.MeshBasicMaterial({ color: 0xff7a00, depthTest: false, transparent: true })); line.renderOrder = 8; scene.add(line); for (const [p, t] of [[pts[0], route.path[0]], [pts[pts.length - 1], route.path[route.path.length - 1]]]) { const s = label(t, '#a84f00', 1.1); s.position.set(p.x, p.y + 2.2, p.z); scene.add(s); ends.push(s); } }
function clearRoute() { for (const o of [line, ...ends]) if (o) scene.remove(o); line = null; ends = []; route = null; $('way').textContent = ''; $('clear').hidden = true; }
const opts = Object.keys(D.places).filter(k => !/^(Elevator|Stairs)/.test(k)).map(k => `<option>${k}</option>`).join(''); $('from').innerHTML = opts; $('to').innerHTML = opts; $('from').value = 'Main entrance'; $('to').value = 'C-304';
$('go').onclick = () => { const a = $('from').value, b = $('to').value; clearRoute(); if (a === b) { $('way').textContent = 'You are already there.'; show(); return; } const r = shortest(a, b); route = { ...r, floors: new Set(r.path.map(p => D.places[p][0])) }; info(null); $('way').textContent = `${r.metres} m: ${r.path.join(' > ')}`; $('clear').hidden = false; const one = route.floors.size === 1; state.floor = one ? [...route.floors][0] : 0; state.spread = !one; state.net = false; show(); home(); };
$('clear').onclick = () => { clearRoute(); show(); };
document.querySelectorAll('[data-floor]').forEach(b => b.onclick = () => { clearRoute(); state.floor = +b.dataset.floor; if (state.floor) state.spread = false; if (pick && state.floor && pick.userData.floor !== state.floor) info(null); show(); home(); });
$('net').onclick = () => { state.net = !state.net; if (state.net && !state.floor && !state.spread) { state.spread = true; home(); } show(); }; $('names').onclick = () => { state.names = !state.names; show(); }; $('spread').onclick = () => { state.spread = !state.spread; show(); home(); }; $('home').onclick = home; $('close').onclick = () => info(null); addEventListener('keydown', e => { if (e.key === 'Escape') info(null); });
function size() { const r = $('stage').getBoundingClientRect(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix(); dirty = true; } new ResizeObserver(size).observe($('stage')); size();
controls.addEventListener('change', () => { dirty = true; });
camera.position.set(-48, 36, 66); controls.target.set(0, 4, 2); camera.position.sub(controls.target).multiplyScalar(far()).add(controls.target); show();
// Names that would cover each other move up or down on the screen. If there is no free place, the name is hidden until you zoom in.
const spot = new THREE.Vector3();
function tidyNames() {
  const used = [], hgt = renderer.domElement.clientHeight, wid = renderer.domElement.clientWidth, k = hgt / 2 * camera.projectionMatrix.elements[5]; scene.updateMatrixWorld(); camera.updateMatrixWorld();
  for (const f of floors) if (f.g.visible) for (const grp of [f.names, f.net]) if (grp.visible) for (const s of grp.children) if (s.isSprite) {
    s.getWorldPosition(spot).applyMatrix4(camera.matrixWorldInverse); if (spot.z > -1) continue;
    const u = k / -spot.z, w = s.scale.x * u / 2 + 1, h = s.scale.y * u / 2 + 1; spot.applyMatrix4(camera.projectionMatrix); const x = (spot.x + 1) / 2 * wid, y = (1 - spot.y) / 2 * hgt;
    const step = [0, 1, -1, 2, -2].find(n => !used.some(q => Math.abs(q[0] - x) < q[2] + w && Math.abs(q[1] - (y + n * h * 2)) < q[3] + h));
    s.material.opacity = step === undefined ? 0 : 1; if (step !== undefined) { s.center.set(0.5, 0.5 + step * h / (h - 1)); used.push([x, y + step * h * 2, w, h]); }
  }
}
renderer.setAnimationLoop(t => { if (fly) { const k = Math.min(1, (performance.now() - fly.s) / 700), e = 1 - (1 - k) ** 3; camera.position.lerpVectors(fly.p0, fly.p, e); controls.target.lerpVectors(fly.t0, fly.t, e); dirty = true; if (k === 1) fly = null; } controls.update(); if (dirty) { tidyNames(); renderer.render(scene, camera); dirty = false; } });
window.hms3d = { state, roomMeshes, info, show };
