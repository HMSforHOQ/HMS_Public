// The hospital as three.js objects, made from the building data in window.HMS. Used by model3d.js (the interactive model) and film.js (the opening of the website).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export const D = window.HMS, H = 3.2, TOP = D.STOREY - 0.3;
export const COLOR = { public: 0xbfe9e0, clinical: 0xc4d8fa, ward: 0xd3eab8, critical: 0xf6c1c1, support: 0xd3d8de, staff: 0xfbe2ab, core: 0xb4bcc6, corridor: 0xf3f5f7 };
export const VC = { 10: 0x2559c7, 20: 0x8a3fc0, 30: 0x0f7fa0, 70: 0xc9353a, 80: 0x007a66, 40: 0xa86400, 50: 0x3d7a1f, 85: 0x007a66, 60: 0x5b3fd0, 65: 0xb02a72, 90: 0x007a66, 75: 0xb5480a };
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
/** Materials and places outside the rooms, by name, so that outside.js can give them a better look. */
export const OUT = { bronze: null, rim: mat(0x8a5a2b, { roughness: 0.5 }), sand: mat(0xe9dfcb), lawn: mat(0x8fc279), soil: mat(0x7a5b3a), paths: [0xc9c1b2, 0xdccb9c, 0xb98d5a].map(c => mat(c)), star: mat(0x00a58c), herb: mat(0x5f9f49, { flatShading: true }), lights: mat(0xffe3a0, { emissive: 0xffc873, emissiveIntensity: 0.9 }), crown: mat(0x6fae58, { flatShading: true }), solar: mat(0x17345c, { roughness: 0.25 }), grass: mat(0xa9c795), road: mat(0x8b939c), line: mat(0xffffff), plaza: mat(0xd9dee3), redPad: mat(0xe5686c), tealPad: mat(0x4fd1b8), van: mat(0xffffff), stripe: mat(0xd6383d), tank: mat(0x9ccfe0), teal: mat(0x00c9a7), red: mat(0xd6383d), court: mat(0x9fcb88), cars: [0xe9edf0, 0x33597d, 0x5a646e].map(c => mat(c, { roughness: 0.4 })) };
export const SITE = { cars: [], trees: [], carBlocks: [], crowns: null };
const PART = { bed: M.bed, couch: M.bed, ortable: M.pillow, desk: M.wood, table: M.wood, counter: M.wood, bench: M.metal, shelf: M.metal, cart: M.metal, scanner: M.wc, chair: M.chair, rack: M.rack, wc: M.wc, basin: M.wc, mat: M.chair };
export const roomMeshes = [], floors = [];

export function label(name, color = '#091420', size = 1) {
  const text = window.tr ? window.tr(name) : name;      // the website has an Arabic version
  const c = document.createElement('canvas'), k = c.getContext('2d'), f = '600 44px Segoe UI, Arial'; k.font = f; const w = Math.ceil(k.measureText(text).width) + 36; c.width = w; c.height = 68;
  k.font = f; k.fillStyle = 'rgba(255,255,255,.93)'; k.beginPath(); k.roundRect(0, 0, w, 68, 16); k.fill(); k.fillStyle = color; k.textBaseline = 'middle'; k.fillText(text, 18, 36);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(w / 68 * 1.25 * size, 1.25 * size, 1); s.renderOrder = 10; return s;
}
// Screens: the pattern is drawn once and repeated, so that each floor needs only one mesh.
OUT.bronze = (() => {
  const s = 256, c = document.createElement('canvas'), k = c.getContext('2d'); c.width = c.height = s; k.fillStyle = '#b07a3e'; k.fillRect(0, 0, s, s); k.globalCompositeOperation = 'destination-out';
  const cut = (p, x, y) => { k.beginPath(); p.forEach(([a, b], i) => k[i ? 'lineTo' : 'moveTo']((a + x) * s, (b + y) * s)); k.fill(); }; cut(D.pattern.star, 0, 0); for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) cut(D.pattern.cross, x, y);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return mat(0xffffff, { map: t, transparent: true, alphaTest: 0.03, side: THREE.DoubleSide, roughness: 0.55 });
})();
function lattice(to, f) {
  const l = [], e = [], o = D.pattern.OUT, t = D.pattern.TILE; if (!f.screens.length) return;
  for (const s of f.screens) {
    const h = s.z1 - s.z0, p = new THREE.PlaneGeometry(s.w, h), uv = p.attributes.uv, south = s.side === 'south', x = south ? s.x : s.x + (s.side === 'west' ? -o : o), y = south ? -o : s.y; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * s.w / t, uv.getY(i) * h / t);
    if (!south) p.rotateY(s.side === 'west' ? -Math.PI / 2 : Math.PI / 2); p.translate(X(x), (s.z0 + s.z1) / 2, Z(y)); l.push(p);
    const r = 0.05, bar = (a, b, z0, z1) => e.push(south ? box(x + a, y - r, x + b, y + r, z0, z1) : box(x - r, y + a, x + r, y + b, z0, z1)), w = s.w / 2; bar(-w, w, s.z0 - r, s.z0 + r); bar(-w, w, s.z1 - r, s.z1 + r); bar(-w - r, -w + r, s.z0, s.z1); bar(w - r, w + r, s.z0, s.z1);
    for (const a of [-w + 0.3, w - 0.3]) for (const z of [s.z0 + 0.1, s.z1 - 0.1]) e.push(south ? box(x + a - 0.03, -o, x + a + 0.03, 0, z - 0.03, z + 0.03) : box(Math.min(x, s.x), y + a - 0.03, Math.max(x, s.x), y + a + 0.03, z - 0.03, z + 0.03));
  }
  const m = mesh(l, OUT.bronze, false); m.renderOrder = 2; to.add(m, mesh(e, OUT.rim));
}
/** Ways of people and goods: flat bands on the floor with an arrow at the end. */
function routes(to, f) {
  const by = {}; for (const w of f.ways) (by[w.kind] = by[w.kind] || []).push(w);
  Object.keys(by).forEach((kind, n) => {
    const z = 0.14 + n * 0.02, l = []; for (const w of by[kind]) w.pts.forEach((b, i) => {
      if (!i) return; const a = w.pts[i - 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]), end = i === w.pts.length - 1, step = kind === 'dirty' ? 1 : len; if (len < 0.05) return;
      for (let q = 0; q < len; q += step) { const d = kind === 'dirty' ? Math.min(0.65, len - q) : len + (end ? 0 : 0.13), g = new THREE.BoxGeometry(d, 0.08, 0.26); g.translate(q + d / 2, 0, 0).rotateY(ang).translate(X(a[0]), z, Z(a[1])); l.push(g.toNonIndexed()); }
      if (end) { const g = new THREE.ConeGeometry(0.5, 1, 3); g.rotateZ(-Math.PI / 2).scale(1, 0.25, 1).rotateY(ang).translate(X(b[0]), z + 0.05, Z(b[1])); l.push(g.toNonIndexed()); }
    });
    const o = new THREE.Mesh(mergeGeometries(l), new THREE.MeshBasicMaterial({ color: D.kinds[kind][1], depthTest: false, transparent: true })); o.renderOrder = 5 + f.n / 2 + n / 20; to.add(o);   // seen over the walls
  });
}
D.floors.forEach((f, i) => {
  const g = new THREE.Group(), net = new THREE.Group(), names = new THREE.Group(), ways = new THREE.Group(), screens = new THREE.Group(), furniture = new THREE.Group(), base = i * D.STOREY; g.userData.base = base; ways.visible = false; g.add(net, names, ways, screens, furniture); floors.push({ g, net, names, ways, screens, furniture, f }); scene.add(g); g.position.y = base;
  const parts = {}, loose = {}; const put = (m, geo, to = parts) => (to[m.uuid] = to[m.uuid] || { m, l: [] }).l.push(geo), turn = (q, geo) => { if (!q.a) return geo; const x = X(q.x + q.w / 2), z = Z(q.y + q.h / 2); return geo.translate(-x, 0, -z).rotateY(-q.a * Math.PI / 180).translate(x, 0, z); };
  const c = D.courtyard;
  for (const q of [[0, 0, D.W, c.y0], [0, c.y1, D.W, D.D], [0, c.y0, c.x0, c.y1], [c.x1, c.y0, D.W, c.y1]]) put(M.slab, box(...q, -0.3, 0));
  for (const m of f.rooms) {
    const o = new THREE.Mesh(box(m.x0 + 0.02, m.y0 + 0.02, m.x1 - 0.02, m.y1 - 0.02, 0, 0.04), mat(m.garden ? 0x9fcb88 : COLOR[m.kind])); o.receiveShadow = true; o.userData = { room: m, floor: f.n }; roomMeshes.push(o); g.add(o);
    for (const q of m.furniture) { put(PART[q.t], turn(q, box(q.x, q.y, q.x + q.w, q.y + q.h, ['table', 'desk', 'counter'].includes(q.t) ? q.z - 0.12 : 0.04, q.z)), loose); if (['table', 'desk', 'counter'].includes(q.t)) put(PART[q.t], box(q.x + 0.08, q.y + 0.08, q.x + q.w - 0.08, q.y + q.h - 0.08, 0.04, q.z - 0.1), loose); if (q.t === 'bed') put(M.pillow, q.w > q.h ? box(q.x + q.w - 0.5, q.y + 0.15, q.x + q.w - 0.1, q.y + q.h - 0.15, q.z, q.z + 0.12) : box(q.x + 0.15, m.y0 < 14 ? q.y + 0.1 : q.y + q.h - 0.5, q.x + q.w - 0.15, m.y0 < 14 ? q.y + 0.5 : q.y + q.h - 0.1, q.z, q.z + 0.12), loose); }
    if (m.bathroom) { const b = m.bathroom, t = 0.05; if (b.door[0] === b.x0 || b.door[0] === b.x1) { put(M.wall, box(b.door[0] - t, b.y0, b.door[0] + t, b.door[1] - 0.4, 0, H)); put(M.wall, box(b.door[0] - t, b.door[1] + 0.4, b.door[0] + t, b.y1, 0, H)); put(M.wall, box(b.x0, b.y1 - t, b.x1, b.y1 + t, 0, H)); } else { put(M.wall, box(b.x1 - t, b.y0, b.x1 + t, b.y1, 0, H)); put(M.wall, box(b.x0, b.y0 - t, b.door[0] - 0.4, b.y0 + t, 0, H)); put(M.wall, box(b.door[0] + 0.4, b.y0 - t, b.x1, b.y0 + t, 0, H)); } }
    if (m.stairs) { const n = 12, len = 3.6, y = (m.y0 + m.y1) / 2, x = m.x0 + 1.6; for (let s = 0; s < n; s++) { put(M.metal, box(x + s * len / n, m.y0 + 0.15, x + (s + 1) * len / n, y - 0.05, s * D.STOREY / 2 / n, (s + 1) * D.STOREY / 2 / n)); put(M.metal, box(x + s * len / n, y + 0.05, x + (s + 1) * len / n, m.y1 - 0.15, D.STOREY - (s + 1) * D.STOREY / 2 / n - 0.2, D.STOREY - s * D.STOREY / 2 / n - 0.17)); } put(M.metal, box(x + len, m.y0 + 0.15, Math.min(x + len + 1.1, m.x1 - 0.15), m.y1 - 0.15, D.STOREY / 2 - 0.15, D.STOREY / 2)); }
    if (m.lifts) for (const x of m.lifts) put(M.metal, box(x - 1, m.y0 + 0.3, x + 1, m.y1 - 0.4, 0.05, 2.4));
    if (m.kind !== 'corridor' && !/Riser/.test(m.name)) { const s = label(m.name, '#091420', 0.95); s.position.set(X((m.x0 + m.x1) / 2), H + 0.9, Z((m.y0 + m.y1) / 2)); names.add(s); }
  }
  // Walls, with the windows cut out: below the sill, above the head, and glass between.
  for (const w of f.walls) {
    const h = w.y0 === w.y1, t = w.ext ? 0.15 : 0.1, a = h ? w.x0 : w.y0, b = h ? w.x1 : w.y1, k = h ? w.y0 : w.x0, m = w.ext ? M.ext : M.wall, court = h && (k === 9.3 || k === 17.7);
    const wins = f.windows.filter(q => q.h === h && Math.abs((h ? q.y : q.x) - k) < 0.01 && (h ? q.x : q.y) > a && (h ? q.x : q.y) < b).map(q => [(h ? q.x : q.y) - q.w / 2, (h ? q.x : q.y) + q.w / 2]).sort((p, q) => p[0] - q[0]);
    const seg = (p, q, z0, z1, mm, tt = t) => { if (q - p > 0.01) put(mm, h ? box(p, k - tt, q, k + tt, z0, z1) : box(k - tt, p, k + tt, q, z0, z1)); };
    let p = a; const top = w.ext ? TOP : H; for (const [u, v] of wins) { const s = court ? 0.15 : 0.9, e = court ? 3 : 2.8; seg(p, u, 0, top, m); seg(u, v, 0, s, m); seg(u, v, e, top, m); seg(u, v, s, e, M.glass, 0.03); const cells = f.windows.find(q => q.pv && h && k === 0 && Math.abs(q.x - (u + v) / 2) < 0.01); if (cells) for (const [x, z, q] of D.cells.window) put(OUT.solar, box(u + x, k - 0.045, u + x + q, k - 0.03, s + z, s + z + q)); else if (f.n === 1 && w.ext && h && k === 0) put(M.shade, box(u - 0.2, -0.75, v + 0.2, -0.15, 2.85, 2.95)); p = v; } seg(p, b, 0, top, m);
  }
  for (const m of f.rooms) for (const [x, y, w, leaves] of m.doors) { const h = y === m.y0 || y === m.y1, ext = h ? y === 0 || y === D.D : x === 0 || x === D.W; put(ext ? M.ext : M.wall, h ? box(x - w / 2, y - 0.1, x + w / 2, y + 0.1, 2.3, ext ? TOP : H) : box(x - 0.1, y - w / 2, x + 0.1, y + w / 2, 2.3, ext ? TOP : H)); if (!m.lifts && !(f.n === 1 && y === 0)) { const s = (h ? (y === m.y0 ? 1 : -1) : (x === m.x0 ? 1 : -1)) * (ext ? -1 : 1); for (const [side, l] of leaves) { const e = side > 0 ? w / 2 - 0.05 : -w / 2, k = Math.min(l, 1); put(M.door, h ? box(x + e, Math.min(y, y + s * k), x + e + 0.05, Math.max(y, y + s * k), 0.05, 2.2) : box(Math.min(x, x + s * k), y + e, Math.max(x, x + s * k), y + e + 0.05, 0.05, 2.2)); } } }
  for (const k in loose) furniture.add(mesh(loose[k].l, loose[k].m));
  lattice(screens, f); routes(ways, f);
  for (const k in parts) g.add(mesh(parts[k].l, parts[k].m, parts[k].m !== M.glass));

  const lines = {}; const dev = {};
  for (const v of D.devices.filter(q => q.floor === f.n)) {
    const col = v.vlan ? VC[v.vlan] : 0x091420, up = v.type === 'ap' || v.type === 'smoke' ? 2.9 : v.type === 'camera' || v.type === 'siren' ? 2.5 : v.type === 'reader' ? 1.2 : v.room[0] === 'K' ? 2.2 : 1.05, o = new THREE.Mesh(v.type === 'ap' ? new THREE.CylinderGeometry(0.42, 0.42, 0.16, 20) : new THREE.BoxGeometry(0.75, 0.5, 0.5), mat(col, { emissive: col, emissiveIntensity: 0.35 })); o.position.set(X(v.x), up, Z(v.y)); o.userData = { device: v, floor: f.n }; net.add(o); dev[v.name] = o;
    const s = label(v.name, css(col), 0.8); s.position.set(X(v.x) + (v.room[0] === 'K' ? 1.8 : 0), up + (v.room[0] === 'K' ? 0 : 0.95), Z(v.y)); net.add(s);
  }
  const sw = D.devices.find(q => q.floor === f.n && q.type === 'switch');
  D.devices.filter(q => q.floor === f.n && q.port).forEach((v, n) => { const cy = (v.y > 13.5 ? 18.2 : 7.2) + n % 8 * 0.2, up = dev[v.name].position.y, top = 3.05; const pts = v.room === sw.room ? [[v.x, v.y, up], [sw.x, sw.y, up]] : [[v.x, v.y, up], [v.x, v.y, top], [v.x, cy, top], [sw.x, cy, top], [sw.x, sw.y, top], [sw.x, sw.y, 2.2]]; const a = lines[v.vlan] = lines[v.vlan] || []; for (let q = 1; q < pts.length; q++) a.push(...[pts[q - 1], pts[q]].map(([x, y, z]) => new THREE.Vector3(X(x), z, Z(y)))); });
  for (const k in lines) net.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lines[k]), new THREE.LineBasicMaterial({ color: VC[k] })));
});

// Courtyard garden
export const garden = new THREE.Group(); {
  const q = D.garden, c = D.courtyard, add = (m, l, s) => garden.add(mesh(l, m, s));
  add(OUT.sand, [box(c.x0 + 0.1, c.y0 + 0.1, c.x1 - 0.1, c.y1 - 0.1, -0.2, 0.02)], false); add(OUT.lawn, q.green.map(b => box(...b, 0, 0.14))); q.surfaces.forEach((b, i) => add(OUT.paths[i], [box(...b.slice(0, 4), 0, 0.05)], false));
  const s = new THREE.Shape(D.pattern.star.map(([x, y]) => new THREE.Vector2((x - 0.5) / D.pattern.STAR * q.square.r, (y - 0.5) / D.pattern.STAR * q.square.r))), g = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }); g.rotateX(-Math.PI / 2).translate(X(q.square.x), 0, Z(q.square.y)); const o = new THREE.Mesh(g, OUT.star); o.receiveShadow = true; garden.add(o);
  add(OUT.soil, q.raised.map(b => box(...b, 0, 0.7))); add(OUT.herb, q.raised.flatMap(b => [0, 1, 2, 3].map(i => { const t = new THREE.IcosahedronGeometry(0.42, 0); t.translate(X((b[0] + b[2]) / 2), 0.85, Z(b[1] + 0.35 + i * 0.63)); return t; })));
  add(M.wood, q.benches.flatMap(b => [box(...b, 0.4, 0.48), box(b[0] + 0.05, b[1] + 0.05, b[2] - 0.05, b[3] - 0.05, 0.05, 0.4)]));
  const [x0, y, x1] = q.rail; add(M.metal, [box(x0, y - 0.03, x1, y + 0.03, 0.86, 0.92), ...Array.from({ length: 6 }, (_, i) => box(x0 + i * (x1 - x0 - 0.06) / 5, y - 0.03, x0 + 0.06 + i * (x1 - x0 - 0.06) / 5, y + 0.03, 0, 0.86))]);
  add(OUT.lights, q.lights.map(([x, y]) => box(x - 0.08, y - 0.08, x + 0.08, y + 0.08, 0, 0.6)));
  const tr = [], lf = []; for (const [x, y, r] of q.trees) { const t = new THREE.CylinderGeometry(0.08, 0.12, 2, 7); t.translate(X(x), 1.05, Z(y)); tr.push(t); const k = new THREE.IcosahedronGeometry(r, 1); k.translate(X(x), 2 + r * 0.8, Z(y)); lf.push(k); } add(M.trunk, tr); add(OUT.crown, lf);
} scene.add(garden);

// Roof and site
export const roof = new THREE.Group(); { const c = D.courtyard, l = []; for (const q of [[14, 0, D.W, c.y0], [14, c.y1, D.W, D.D], [14, c.y0, c.x0, c.y1], [c.x1, c.y0, D.W, c.y1], [0, 0, 14, D.GY[1]], [0, D.GY[4], 14, D.D]]) l.push(box(...q, -0.3, 0)); for (const q of [[0, 0, D.W, 0.25], [0, D.D - 0.25, D.W, D.D], [0, 0, 0.25, D.D], [D.W - 0.25, 0, D.W, D.D]]) l.push(box(...q, 0, 1.1)); roof.add(mesh(l, M.slab)); roof.add(mesh(D.roofUnits.map(([, x0, y0, x1, y1, h]) => box(x0, y0, x1, y1, 0, h)), M.metal)); const p = D.solar.map(q => box(...q, 0.25, 0.35)); roof.add(mesh(p, OUT.solar)); roof.userData.base = 3 * D.STOREY; } scene.add(roof);
// Solar roofs over the visitor parking, low in the south. The building stands at 28,30 of the site and the parking ground is at -0.50.
{ const pv = [], steel = [], { low, high, roofs } = D.canopy, G = -0.5; for (const [a, b, c, d] of roofs) { const x0 = a - 28, y0 = b - 30, x1 = c - 28, y1 = d - 30, rise = (g, k = high - low) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + (Z(y0) - p.getZ(i)) / (y1 - y0) * k); g.computeVertexNormals(); return g; };
  for (let x = x0; x < x1 - 0.1; x += 2.5) for (let i = 0; i < 2; i++) pv.push(rise(box(x + 0.06, y0 + 0.06 + i * 2.5, x + 2.44, y0 + 2.44 + i * 2.5, G + low, G + low + 0.06)));
  for (let x = x0; x <= x1 + 0.1; x += 7.5) steel.push(rise(box(x - 0.08, y0, x + 0.08, y1, G + low - 0.2, G + low)), box(x - 0.1, y0 + 2.4, x + 0.1, y0 + 2.6, G, G + (low + high) / 2 - 0.2)); } scene.add(mesh(pv, OUT.solar), mesh(steel, M.metal)); }
{ const ox = -28, oy = -30, r = (a, b, c, d, z0, z1, m) => scene.add(mesh([box(a + ox, b + oy, c + ox, d + oy, z0, z1)], m, false)); r(-60, -60, 190, 140, -0.9, -0.62, OUT.grass); const road = OUT.road, ln = OUT.line;
  for (const q of [[-60, -9, 190, -1.5], [8, -1.5, 15, 68], [105, -1.5, 112, 68], [15, 18, 105, 25], [15, 61, 105, 68], [15, 1.5, 105, 18]]) r(...q, -0.62, -0.5, road); r(26, 25, 100, 59, -0.62, -0.31, OUT.plaza); r(75, 25, 86, 30, -0.31, -0.28, OUT.redPad); r(27, 25, 37, 30, -0.31, -0.28, OUT.tealPad);
  const l = [], cars = [[], [], []]; for (let i = 0; i <= 30; i++) for (const y of [1.6, 12.9]) { l.push(box(19 + i * 2.5 + ox, y + oy, 19.1 + i * 2.5 + ox, y + 5 + oy, -0.5, -0.47)); if (i < 30 && (i * 7 + y * 10 | 0) % 5 < 2) SITE.cars.push([20.35 + i * 2.5 + ox, y + 2.5 + oy, (i + (y | 0)) % 3]), cars[(i + (y | 0)) % 3].push(box(19.5 + i * 2.5 + ox, y + 0.4 + oy, 21.2 + i * 2.5 + ox, y + 4.6 + oy, -0.2, 0.55), box(19.65 + i * 2.5 + ox, y + 1.4 + oy, 21.05 + i * 2.5 + ox, y + 3.6 + oy, 0.55, 1.05)); } scene.add(mesh(l, ln, false)); SITE.carBlocks = cars.map((c, i) => mesh(c, OUT.cars[i])); scene.add(...SITE.carBlocks);
  scene.add(mesh([box(50.6, -4.6, 52.8, -0.6, 0.1, 2.3)], OUT.van), mesh([box(50.55, -4.7, 52.85, -0.55, 1.2, 1.45)], OUT.stripe)); r(116, 33, 125, 40, -0.62, 2.4, M.metal); r(116, 43, 125, 50, -0.62, 2.8, OUT.tank); r(116, 53, 125, 58, -0.62, 3.2, M.wc);
  // Both entrance roofs: a coloured frame, and in it glass with solar cells.
  D.glassRoofs.forEach(([, a, b, c, d, lo, hi], i) => { const e = 0.2; scene.add(mesh([box(a, b, c, b + e, lo, hi), box(a, d - e, c, d, lo, hi), box(a, b + e, a + e, d - e, lo, hi), box(c - e, b + e, c, d - e, lo, hi)], [OUT.teal, OUT.red][i]), mesh([box(a + e, b + e, c - e, d - e, hi - 0.1, hi - 0.06)], M.glass, false), mesh(D.cells.roofs[i].map(([x, y, s]) => box(a + e + x, b + e + y, a + e + x + s, b + e + y + s, hi - 0.06, hi - 0.05)), OUT.solar)); });
  scene.add(mesh([box(0.7, -2.5, 0.95, -2.25, -0.3, 3), box(6.05, -2.5, 6.3, -2.25, -0.3, 3), box(48.2, -4.8, 48.5, -4.5, -0.3, 3.3), box(56.5, -4.8, 56.8, -4.5, -0.3, 3.3)], M.metal));
  r(28 + 30.1, 30 + 9.4, 28 + 53.9, 30 + 17.6, -0.31, -0.2, OUT.court);
  const tr = [], lf = []; for (const [x, y, s] of [...[20, 32, 44, 56, 68, 80, 92, 104].map(x => [x, 71, 1]), [21, 34, 1], [21, 42, 1], [21, 50, 1], [21, 57, 1], [116, 8, 1], [121, 14, 1], [116, 20, 1], [121, 26, 1], [4, 22, 1], [4, 14, 1]]) { SITE.trees.push([x + ox, y + oy, 1.9 * s]); const t = new THREE.CylinderGeometry(0.18 * s, 0.25 * s, 2.6 * s, 7); t.translate(X(x + ox), 0.8 * s, Z(y + oy)); tr.push(t); const c = new THREE.IcosahedronGeometry(1.9 * s, 1); c.translate(X(x + ox), 3.3 * s, Z(y + oy)); lf.push(c); } scene.add(mesh(tr, M.trunk), mesh(lf, OUT.crown)); }

// The logo of the hospital on the south wall. It hangs on its floor, so it moves and hides with it.
const face = document.createElement('canvas'); face.width = face.height = 1024; const faceMap = new THREE.CanvasTexture(face); faceMap.colorSpace = THREE.SRGBColorSpace; faceMap.anisotropy = 8;
const paint = img => { const k = face.getContext('2d'), h = 780; k.fillStyle = '#fff'; k.fillRect(0, 0, 1024, 1024); if (img) { const w = h * img.naturalWidth / img.naturalHeight; k.drawImage(img, 512 - w / 2, 512 - h / 2, w, h); } faceMap.needsUpdate = true; }; paint();
export const signFace = new THREE.MeshStandardMaterial({ map: faceMap, emissive: 0xffffff, emissiveMap: faceMap, emissiveIntensity: 0.12, roughness: 0.35 });
{ const s = D.sign, g = new THREE.Group(), put = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); }; g.position.set(X(s.x), s.z, Z(-0.15));
  put(new THREE.CylinderGeometry(s.r + 0.08, s.r + 0.08, 0.26, 72).rotateX(Math.PI / 2).translate(0, 0, 0.13), mat(0x091420, { metalness: 0.4, roughness: 0.4 })); put(new THREE.CircleGeometry(s.r, 72).translate(0, 0, 0.27), signFace); floors[s.floor - 1].g.add(g); }
/** Ready when the logo is painted: a page that draws only after a change has to draw once more. */
export const signReady = (async () => { const i = new Image(); i.src = D.logo; await i.decode(); paint(i); })().catch(e => console.warn('The logo could not be drawn:', e.message));

/** Corner points of a way through the building, at the present height of each floor. */
export function wayPoints(path) {
  const pts = [];
  path.forEach((p, i) => { const [f, x, y] = D.places[p], z = floors[f - 1].g.position.y + 0.55; if (i) { const q = path[i - 1], v = D.via[q + '|' + p] || (D.via[p + '|' + q] || []).slice().reverse(); if (D.places[q][0] === f) for (const [a, b] of v) pts.push(new THREE.Vector3(X(a), z, Z(b))); } pts.push(new THREE.Vector3(X(x), z, Z(y))); });
  return pts;
}
/** Dijkstra on the same map as the program. */
export function shortest(a, b) { const dist = { [a]: 0 }, prev = {}, done = new Set(); for (;;) { let u = null; for (const k in dist) if (!done.has(k) && (u === null || dist[k] < dist[u])) u = k; if (u === null || u === b) break; done.add(u); for (const [p, q, m] of D.map) for (const [s, t] of [[p, q], [q, p]]) if (s === u && (dist[t] === undefined || dist[u] + m < dist[t])) { dist[t] = dist[u] + m; prev[t] = u; } } const path = [b]; while (path[0] !== a) path.unshift(prev[path[0]]); return { path, metres: dist[b] }; }
