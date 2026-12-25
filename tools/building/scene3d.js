// The hospital as three.js objects, made from the building data in window.HMS. Used by model3d.js (the interactive model) and film.js (the opening of the website).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export const D = window.HMS, H = 3.2;
export const COLOR = { public: 0xbfe9e0, clinical: 0xc4d8fa, ward: 0xd3eab8, critical: 0xf6c1c1, support: 0xd3d8de, staff: 0xfbe2ab, core: 0xb4bcc6, corridor: 0xf3f5f7 };
export const VC = { 10: 0x2559c7, 20: 0x8a3fc0, 30: 0x0f7fa0, 70: 0xc9353a, 80: 0x007a66, 40: 0xa86400, 50: 0x3d7a1f, 85: 0x007a66, 60: 0x5b3fd0, 65: 0xb02a72, 90: 0x007a66 };
export const css = c => '#' + c.toString(16).padStart(6, '0');

export const scene = new THREE.Scene(); scene.background = new THREE.Color(0xdfe8ef); scene.fog = new THREE.Fog(0xdfe8ef, 160, 330);
export const sky = new THREE.HemisphereLight(0xffffff, 0x9fb0a0, 1.7); scene.add(sky);
export const sun = new THREE.DirectionalLight(0xfff4e0, 2.2); sun.position.set(-50, 85, 70); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 60, bottom: -60, near: 10, far: 220 }); scene.add(sun);

// Plan metres to the scene: x to the east, z to the south, building centred on the origin.
export const X = x => x - D.W / 2, Z = y => D.D / 2 - y;
export const box = (x0, y0, x1, y1, z0, z1) => { const g = new THREE.BoxGeometry(x1 - x0, z1 - z0, y1 - y0); g.translate(X((x0 + x1) / 2), (z0 + z1) / 2, Z((y0 + y1) / 2)); return g; };
export const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
export const mesh = (geos, m, shadow = true) => { const o = new THREE.Mesh(mergeGeometries(geos), m); o.castShadow = shadow; o.receiveShadow = true; return o; };
export const M = { wall: mat(0xffffff), ext: mat(0xe8ecef), glass: mat(0x8fc3ea, { transparent: true, opacity: 0.45, roughness: 0.1 }), door: mat(0x9a7448), bed: mat(0xffffff), pillow: mat(0x7fd8c8), wood: mat(0xb98d5a), metal: mat(0x7a8794, { metalness: 0.3 }), chair: mat(0x1f8f7d), rack: mat(0x1a2430), slab: mat(0xc3cad1), shade: mat(0x091420), wc: mat(0xf9fbfc), leaf: mat(0x6fae58), trunk: mat(0x7a5b3a) };
const PART = { bed: M.bed, couch: M.bed, ortable: M.pillow, desk: M.wood, table: M.wood, counter: M.wood, bench: M.metal, shelf: M.metal, cart: M.metal, scanner: M.wc, chair: M.chair, rack: M.rack, wc: M.wc, basin: M.wc, mat: M.chair };
export const roomMeshes = [], floors = [];

export function label(text, color = '#091420', size = 1) {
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
export const roof = new THREE.Group(); { const c = D.courtyard, l = []; for (const q of [[14, 0, D.W, c.y0], [14, c.y1, D.W, D.D], [14, c.y0, c.x0, c.y1], [c.x1, c.y0, D.W, c.y1], [0, 0, 14, 6.7], [0, 20.3, 14, D.D]]) l.push(box(...q, -0.3, 0)); for (const q of [[0, 0, D.W, 0.25], [0, D.D - 0.25, D.W, D.D], [0, 0, 0.25, D.D], [D.W - 0.25, 0, D.W, D.D]]) l.push(box(...q, 0, 0.9)); roof.add(mesh(l, M.slab)); roof.add(mesh([box(56, 21, 61, 25, 0, 1.8), box(47, 21, 52, 25, 0, 1.8), box(38, 21, 43, 25, 0, 1.8), box(23.6, 14.7, 30, 17.7, 0, 2.6)], M.metal)); const p = []; for (let x = 36; x < 60; x += 2.6) for (const y of [1.2, 4]) p.push(box(x, y, x + 2.3, y + 1.8, 0.25, 0.35)); roof.add(mesh(p, mat(0x17345c, { roughness: 0.25 }))); roof.userData.base = 12; } scene.add(roof);
{ const ox = -28, oy = -30, r = (a, b, c, d, z0, z1, m) => scene.add(mesh([box(a + ox, b + oy, c + ox, d + oy, z0, z1)], m, false)); r(-60, -60, 190, 140, -0.9, -0.62, mat(0xa9c795)); const road = mat(0x8b939c), ln = mat(0xffffff);
  for (const q of [[-60, -9, 190, -1.5], [8, -1.5, 15, 68], [105, -1.5, 112, 68], [15, 18, 105, 25], [15, 61, 105, 68], [15, 1.5, 105, 18]]) r(...q, -0.62, -0.5, road); r(26, 25, 100, 59, -0.62, -0.31, mat(0xd9dee3)); r(75, 25, 86, 30, -0.31, -0.28, mat(0xe5686c)); r(27, 25, 37, 30, -0.31, -0.28, mat(0x4fd1b8));
  const l = [], cars = [[], [], []]; for (let i = 0; i <= 30; i++) for (const y of [1.6, 12.9]) { l.push(box(19 + i * 2.5 + ox, y + oy, 19.1 + i * 2.5 + ox, y + 5 + oy, -0.5, -0.47)); if (i < 30 && (i * 7 + y * 10 | 0) % 5 < 2) cars[(i + (y | 0)) % 3].push(box(19.5 + i * 2.5 + ox, y + 0.4 + oy, 21.2 + i * 2.5 + ox, y + 4.6 + oy, -0.2, 0.55), box(19.65 + i * 2.5 + ox, y + 1.4 + oy, 21.05 + i * 2.5 + ox, y + 3.6 + oy, 0.55, 1.05)); } scene.add(mesh(l, ln, false)); [0xe9edf0, 0x33597d, 0x5a646e].forEach((c, i) => scene.add(mesh(cars[i], mat(c, { roughness: 0.4 }))));
  scene.add(mesh([box(50.6, -4.6, 52.8, -0.6, 0.1, 2.3)], mat(0xffffff)), mesh([box(50.55, -4.7, 52.85, -0.55, 1.2, 1.45)], mat(0xd6383d))); r(116, 33, 125, 40, -0.62, 2.4, M.metal); r(116, 43, 125, 50, -0.62, 2.8, mat(0x9ccfe0)); r(116, 53, 125, 58, -0.62, 3.2, M.wc);
  scene.add(mesh([box(0.5, -2.6, 6.5, 0, 3, 3.3)], mat(0x00c9a7)), mesh([box(48, -5, 57, 0, 3.3, 3.6)], mat(0xd6383d)), mesh([box(0.7, -2.5, 0.95, -2.25, -0.3, 3), box(6.05, -2.5, 6.3, -2.25, -0.3, 3), box(48.2, -4.8, 48.5, -4.5, -0.3, 3.3), box(56.5, -4.8, 56.8, -4.5, -0.3, 3.3)], M.metal));
  r(28 + 30.1, 30 + 9.4, 28 + 53.9, 30 + 17.6, -0.31, 0.02, mat(0x9fcb88));
  const tr = [], lf = []; for (const [x, y, s] of [...[20, 32, 44, 56, 68, 80, 92, 104].map(x => [x, 71, 1]), [21, 34, 1], [21, 42, 1], [21, 50, 1], [21, 57, 1], [116, 8, 1], [121, 14, 1], [116, 20, 1], [121, 26, 1], [4, 22, 1], [4, 14, 1], [61.5, 43.5, 0.75], [67, 42.4, 0.65], [74, 44.6, 0.75], [78.8, 42.6, 0.65]]) { const t = new THREE.CylinderGeometry(0.18 * s, 0.25 * s, 2.6 * s, 7); t.translate(X(x + ox), 0.8 * s, Z(y + oy)); tr.push(t); const c = new THREE.IcosahedronGeometry(1.9 * s, 1); c.translate(X(x + ox), 3.3 * s, Z(y + oy)); lf.push(c); } scene.add(mesh(tr, M.trunk), mesh(lf, mat(0x6fae58, { flatShading: true }))); }

/** Corner points of a way through the building, at the present height of each floor. */
export function wayPoints(path) {
  const pts = [];
  path.forEach((p, i) => { const [f, x, y] = D.places[p], z = floors[f - 1].g.position.y + 0.55; if (i) { const q = path[i - 1], v = D.via[q + '|' + p] || (D.via[p + '|' + q] || []).slice().reverse(); if (D.places[q][0] === f) for (const [a, b] of v) pts.push(new THREE.Vector3(X(a), z, Z(b))); } pts.push(new THREE.Vector3(X(x), z, Z(y))); });
  return pts;
}
/** Dijkstra on the same map as the program. */
export function shortest(a, b) { const dist = { [a]: 0 }, prev = {}, done = new Set(); for (;;) { let u = null; for (const k in dist) if (!done.has(k) && (u === null || dist[k] < dist[u])) u = k; if (u === null || u === b) break; done.add(u); for (const [p, q, m] of D.map) for (const [s, t] of [[p, q], [q, p]]) if (s === u && (dist[t] === undefined || dist[u] + m < dist[t])) { dist[t] = dist[u] + m; prev[t] = u; } } const path = [b]; while (path[0] !== a) path.unshift(prev[path[0]]); return { path, metres: dist[b] }; }
